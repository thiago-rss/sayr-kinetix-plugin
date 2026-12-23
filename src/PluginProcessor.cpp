#include "PluginProcessor.h"
#include "PluginEditor.h"
#include <cmath>
#include <algorithm>

namespace
{
constexpr float kTwoPi = 6.28318530717958647692f;
constexpr float kPi = 3.14159265358979323846f;

inline float sanitize (float v)
{
    return std::isfinite (v) ? v : 0.0f;
}

// 7 universal scales in fractional semitones (supports 24-TET quarter-tones)
struct ScaleDef
{
    int length;
    double steps[12];
};

constexpr ScaleDef kScales[7] = {
    { 5,  { 0.0, 2.0, 4.0, 7.0, 9.0 } },                                             // 0: Pentatônica
    { 12, { 0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0 } },        // 1: Cromática
    { 7,  { 0.0, 2.0, 3.0, 5.0, 7.0, 9.0, 10.0 } },                                  // 2: Dórica
    { 7,  { 0.0, 2.0, 3.5, 5.0, 7.0, 9.0, 10.5 } },                                  // 3: 24-TET (3ª/7ª neutras)
    { 7,  { 0.0, 1.5, 3.0, 5.0, 7.0, 8.0, 10.0 } },                                  // 4: 24-TET (2ª neutra)
    { 7,  { 0.0, 1.0, 4.0, 5.0, 7.0, 8.0, 10.0 } },                                  // 5: 24-TET (2ª aumentada)
    { 7,  { 0.0, 1.5, 3.0, 4.0, 7.0, 8.0, 10.0 } }                                   // 6: 24-TET (4ª diminuta)
};
} // namespace

SayrKinetixAudioProcessor::SayrKinetixAudioProcessor()
    : AudioProcessor (BusesProperties()
                          .withInput ("Input", juce::AudioChannelSet::stereo(), true)
                          .withOutput ("Output", juce::AudioChannelSet::stereo(), true)),
      apvts (*this, nullptr, "PARAMETERS", createParameterLayout())
{
}

juce::AudioProcessorValueTreeState::ParameterLayout SayrKinetixAudioProcessor::createParameterLayout()
{
    std::vector<std::unique_ptr<juce::RangedAudioParameter>> params;
    params.push_back (std::make_unique<juce::AudioParameterFloat> ("cutoff", "Cutoff", juce::NormalisableRange<float> (200.0f, 12000.0f, 1.0f, 0.35f), 3600.0f));
    params.push_back (std::make_unique<juce::AudioParameterFloat> ("reso", "Resonance", 0.05f, 0.85f, 0.28f));
    params.push_back (std::make_unique<juce::AudioParameterFloat> ("delayMix", "Delay Mix", 0.0f, 0.75f, 0.28f));
    params.push_back (std::make_unique<juce::AudioParameterFloat> ("attackMs", "Attack", 5.0f, 800.0f, 25.0f));
    params.push_back (std::make_unique<juce::AudioParameterFloat> ("releaseSec", "Release", 0.08f, 3.0f, 0.45f));
    params.push_back (std::make_unique<juce::AudioParameterFloat> ("slew", "Slew", 0.05f, 0.95f, 0.25f));
    return { params.begin(), params.end() };
}

void SayrKinetixAudioProcessor::prepareToPlay (double sampleRate, int)
{
    currentSampleRate = std::max (22050.0, sampleRate);
    delayL.fill (0.0f);
    delayR.fill (0.0f);
    delayWrite = 0;

    for (auto& ch : fdnBuf) ch.fill (0.0f);
    fdnWrite.fill (0);
    fdnLp.fill (0.0f);
    fdnLfoPhase = 0.0;

    dcX1L = dcY1L = dcX1R = dcY1R = 0.0f;
    smoothCutoff = paramCutoffHz.load();
    smoothKinetic = 0.0f;
    smoothX = 0.5f;

    for (auto& v : voices)
    {
        v.active = false;
        v.env = 0.0f;
        v.envStage = 0;
        v.ksBuf.fill (0.0f);
        v.svfIc1 = v.svfIc2 = 0.0f;
    }
}

void SayrKinetixAudioProcessor::releaseResources() {}

bool SayrKinetixAudioProcessor::isBusesLayoutSupported (const BusesLayout& layouts) const
{
    const auto out = layouts.getMainOutputChannelSet();
    if (out != juce::AudioChannelSet::mono() && out != juce::AudioChannelSet::stereo())
        return false;
    return true;
}

float SayrKinetixAudioProcessor::nextNoise()
{
    rngState ^= rngState << 13;
    rngState ^= rngState >> 17;
    rngState ^= rngState << 5;
    return (static_cast<float> (rngState & 0xFFFFu) / 32768.0f) - 1.0f;
}

double SayrKinetixAudioProcessor::quantizeToScaleHz (int degreeOffset) const
{
    const int sIdx = std::clamp (scaleIndex.load (std::memory_order_relaxed), 0, 6);
    const auto& sc = kScales[sIdx];
    const int root = std::clamp (rootMidi.load (std::memory_order_relaxed), 24, 72);

    // Map semitone-ish offset cleanly onto scale degrees across octaves
    int oct = 0;
    int deg = degreeOffset;
    while (deg < 0) { deg += sc.length; --oct; }
    while (deg >= sc.length) { deg -= sc.length; ++oct; }

    const double midiFloat = static_cast<double> (root) + static_cast<double> (oct * 12) + sc.steps[deg];
    return 440.0 * std::pow (2.0, (midiFloat - 69.0) / 12.0);
}

void SayrKinetixAudioProcessor::setRunning (bool shouldRun)
{
    running.store (shouldRun, std::memory_order_relaxed);
}

void SayrKinetixAudioProcessor::setEngineMode (int mode)
{
    engineMode.store (std::clamp (mode, 0, 2), std::memory_order_relaxed);
}

void SayrKinetixAudioProcessor::setScaleIndex (int scaleIdx)
{
    scaleIndex.store (std::clamp (scaleIdx, 0, 6), std::memory_order_relaxed);
}

void SayrKinetixAudioProcessor::setRootMidi (int rootNote)
{
    rootMidi.store (std::clamp (rootNote, 24, 72), std::memory_order_relaxed);
}

void SayrKinetixAudioProcessor::setSynthParams (float cutoffHz, float reso01, float delayMix01, float attackMs, float releaseSec, float slew01)
{
    paramCutoffHz.store (std::clamp (cutoffHz, 200.0f, 12000.0f), std::memory_order_relaxed);
    paramReso.store (std::clamp (reso01, 0.05f, 0.85f), std::memory_order_relaxed);
    paramDelayMix.store (std::clamp (delayMix01, 0.0f, 0.75f), std::memory_order_relaxed);
    paramAttackMs.store (std::clamp (attackMs, 5.0f, 800.0f), std::memory_order_relaxed);
    paramReleaseSec.store (std::clamp (releaseSec, 0.08f, 3.0f), std::memory_order_relaxed);
    paramSlew.store (std::clamp (slew01, 0.05f, 0.95f), std::memory_order_relaxed);
}

void SayrKinetixAudioProcessor::updatePhysicsMod (float x01, float y01, float speed01, float dist01, float kinetic01)
{
    modX.store (std::clamp (x01, 0.0f, 1.0f), std::memory_order_relaxed);
    modY.store (std::clamp (y01, 0.0f, 1.0f), std::memory_order_relaxed);
    modSpeed.store (std::clamp (speed01, 0.0f, 1.0f), std::memory_order_relaxed);
    modDist.store (std::clamp (dist01, 0.0f, 1.0f), std::memory_order_relaxed);
    modKinetic.store (std::clamp (kinetic01, 0.0f, 1.0f), std::memory_order_relaxed);
}

void SayrKinetixAudioProcessor::enqueuePhysicsTrigger (int noteOffset, float velocity, float pan, float brightness)
{
    const int w = queueWrite.load (std::memory_order_relaxed);
    const int nextW = (w + 1) % kQueueCap;
    if (nextW == queueRead.load (std::memory_order_acquire))
        return;

    TriggerEvent ev;
    ev.noteOffset = noteOffset;
    ev.velocity = std::clamp (velocity, 0.12f, 1.0f);
    ev.pan = std::clamp (pan, 0.08f, 0.92f);
    ev.brightness = std::clamp (brightness, 0.0f, 1.0f);
    ev.isMidiNote = false;
    triggerQueue[static_cast<size_t> (w)] = ev;
    queueWrite.store (nextW, std::memory_order_release);
}

void SayrKinetixAudioProcessor::panicAllVoices()
{
    panicRequested.store (true, std::memory_order_release);
}

void SayrKinetixAudioProcessor::triggerVoiceInternal (const TriggerEvent& ev)
{
    // Steal oldest or first inactive voice
    int chosen = -1;
    for (int i = 0; i < kMaxVoices; ++i)
    {
        if (! voices[static_cast<size_t> (i)].active) { chosen = i; break; }
    }
    if (chosen < 0)
    {
        chosen = nextVoiceCursor;
        nextVoiceCursor = (nextVoiceCursor + 1) % kMaxVoices;
    }

    auto& v = voices[static_cast<size_t> (chosen)];
    v.active = true;
    v.engine = engineMode.load (std::memory_order_relaxed);
    v.freqHz = ev.isMidiNote
                   ? 440.0 * std::pow (2.0, (static_cast<double> (ev.midiNote) - 69.0) / 12.0)
                   : quantizeToScaleHz (ev.noteOffset);
    v.freqHz = std::clamp (v.freqHz, 45.0, 4200.0);
    v.velocity = ev.velocity;
    v.pan = ev.pan;
    v.env = (v.engine == 0) ? 1.0f : 0.001f;
    v.envStage = (v.engine == 0) ? 2 : 1;
    v.ageSec = 0.0f;
    v.holdSec = (v.engine == 2) ? 0.55f : 0.18f;
    v.phaseA = 0.0;
    v.phaseB = 0.0;
    v.phaseC = 0.0;
    v.modIndex = 1.6f + ev.velocity * 3.8f + ev.brightness * 2.6f;
    v.svfIc1 = 0.0f;
    v.svfIc2 = 0.0f;

    // Seed Karplus-Strong delay line with filtered noise + soft impulse
    const float period = std::clamp (static_cast<float> (currentSampleRate / v.freqHz), 12.0f, static_cast<float> (kKarplusMaxDelay - 4));
    v.ksDelaySamples = period;
    v.ksLp = 0.0f;
    v.ksBuf.fill (0.0f);
    const int fillLen = std::min (kKarplusMaxDelay - 1, static_cast<int> (period) + 2);
    float prev = 0.0f;
    const float dampSeed = 0.35f + 0.50f * ev.brightness;
    for (int i = 0; i < fillLen; ++i)
    {
        const float raw = nextNoise() * 0.72f + 0.28f * std::sin (kTwoPi * static_cast<float> (i) / std::max (1.0f, period));
        prev = prev + dampSeed * (raw - prev);
        v.ksBuf[static_cast<size_t> (i)] = prev * ev.velocity;
    }
    v.ksWrite = fillLen % kKarplusMaxDelay;

    lastTriggeredHz.store (v.freqHz, std::memory_order_relaxed);
}

void SayrKinetixAudioProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midiMessages)
{
    juce::ScopedNoDenormals noDenormals;

    const int numSamples = buffer.getNumSamples();
    const int numCh = buffer.getNumChannels();
    if (numSamples <= 0 || numCh <= 0) return;

    if (panicRequested.exchange (false, std::memory_order_acq_rel))
    {
        for (auto& v : voices) { v.active = false; v.env = 0.0f; v.envStage = 0; }
        delayL.fill (0.0f);
        delayR.fill (0.0f);
        for (auto& ch : fdnBuf) ch.fill (0.0f);
    }

    // Consume incoming DAW MIDI notes
    for (const auto meta : midiMessages)
    {
        const auto msg = meta.getMessage();
        if (msg.isNoteOn())
        {
            TriggerEvent ev;
            ev.isMidiNote = true;
            ev.midiNote = msg.getNoteNumber();
            ev.velocity = std::max (0.15f, msg.getFloatVelocity());
            ev.pan = 0.5f;
            ev.brightness = 0.65f;
            triggerVoiceInternal (ev);
        }
    }

    // Drain UI physics trigger queue
    int r = queueRead.load (std::memory_order_relaxed);
    const int w = queueWrite.load (std::memory_order_acquire);
    while (r != w)
    {
        triggerVoiceInternal (triggerQueue[static_cast<size_t> (r)]);
        r = (r + 1) % kQueueCap;
    }
    queueRead.store (r, std::memory_order_release);

    const float sr = static_cast<float> (currentSampleRate);
    const float invSr = 1.0f / sr;
    const float targetCutoff = paramCutoffHz.load (std::memory_order_relaxed);
    const float reso = paramReso.load (std::memory_order_relaxed);
    const float delayMix = paramDelayMix.load (std::memory_order_relaxed);
    const float attackSec = std::max (0.005f, paramAttackMs.load (std::memory_order_relaxed) * 0.001f);
    const float releaseSec = std::max (0.08f, paramReleaseSec.load (std::memory_order_relaxed));
    const float slew = paramSlew.load (std::memory_order_relaxed);

    const float targetKinetic = modKinetic.load (std::memory_order_relaxed);
    const float targetX = modX.load (std::memory_order_relaxed);
    const float slewCoeff = std::clamp (0.0005f + (1.0f - slew) * 0.015f, 0.0003f, 0.05f);

    const float attackStep = invSr / attackSec;
    const float releaseCoeff = std::exp (-invSr / std::max (0.04f, releaseSec * 0.45f));
    const float svfK = std::clamp (2.0f - 1.85f * reso, 0.18f, 1.95f);

    const int delayLenL = std::clamp (static_cast<int> (sr * 0.31f), 64, kDelayMaxSamples - 2);
    const int delayLenR = std::clamp (static_cast<int> (sr * 0.43f), 64, kDelayMaxSamples - 2);
    constexpr int kFdnDelays[kFdnSize] = { 1621, 2143, 2791, 3557 };

    auto* outL = buffer.getWritePointer (0);
    auto* outR = (numCh > 1) ? buffer.getWritePointer (1) : outL;

    float rmsAcc = 0.0f;

    for (int i = 0; i < numSamples; ++i)
    {
        smoothCutoff += slewCoeff * (targetCutoff - smoothCutoff);
        smoothKinetic += slewCoeff * (targetKinetic - smoothKinetic);
        smoothX += slewCoeff * (targetX - smoothX);

        const float modCutoffHz = std::clamp (smoothCutoff * (0.65f + smoothKinetic * 0.95f), 180.0f, sr * 0.42f);
        const float svfG = std::tan (kPi * modCutoffHz * invSr);
        const float svfA1 = 1.0f / (1.0f + svfG * (svfG + svfK));
        const float svfA2 = svfG * svfA1;
        const float svfA3 = svfG * svfA2;

        float mixL = 0.0f;
        float mixR = 0.0f;

        for (auto& v : voices)
        {
            if (! v.active) continue;
            v.ageSec += invSr;

            float sig = 0.0f;
            if (v.engine == 0)
            {
                // Karplus-Strong physical string
                const int readIdx = (v.ksWrite - static_cast<int> (v.ksDelaySamples) + kKarplusMaxDelay) % kKarplusMaxDelay;
                const int readNext = (readIdx + 1) % kKarplusMaxDelay;
                const float frac = v.ksDelaySamples - std::floor (v.ksDelaySamples);
                const float dSample = v.ksBuf[static_cast<size_t> (readIdx)] * (1.0f - frac)
                                    + v.ksBuf[static_cast<size_t> (readNext)] * frac;

                // Brightness-dependent lowpass in feedback loop
                const float lpCoeff = std::clamp (0.28f + (modCutoffHz / 12000.0f) * 0.58f, 0.22f, 0.88f);
                v.ksLp = v.ksLp + lpCoeff * (dSample - v.ksLp);
                const float fb = std::clamp (0.986f + std::min (0.0115f, releaseSec * 0.0042f), 0.984f, 0.9978f);
                v.ksBuf[static_cast<size_t> (v.ksWrite)] = sanitize (v.ksLp * fb);
                v.ksWrite = (v.ksWrite + 1) % kKarplusMaxDelay;

                sig = dSample * 1.15f;
                v.env *= releaseCoeff;
                if (v.ageSec > releaseSec * 2.2f + 0.6f && std::abs (v.ksLp) < 0.0004f)
                    v.active = false;
            }
            else if (v.engine == 1)
            {
                // Expressive 2-op FM bell / harmonic mallet
                if (v.envStage == 1)
                {
                    v.env += attackStep;
                    if (v.env >= 1.0f) { v.env = 1.0f; v.envStage = 2; }
                }
                else
                {
                    v.env *= releaseCoeff;
                    if (v.env < 0.0005f) { v.active = false; continue; }
                }

                const double inc = v.freqHz / currentSampleRate;
                v.phaseA += inc;
                v.phaseB += inc * 2.756; // subtle inharmonic metallic ratio
                if (v.phaseA >= 1.0) v.phaseA -= 1.0;
                if (v.phaseB >= 1.0) v.phaseB -= 1.0;

                const float idx = v.modIndex * (0.25f + 0.75f * v.env);
                const float mod = std::sin (static_cast<float> (v.phaseB) * kTwoPi);
                sig = std::sin (static_cast<float> (v.phaseA) * kTwoPi + mod * idx) * v.env * v.velocity * 0.62f;
            }
            else
            {
                // Ethereal 3-oscillator Pad
                if (v.envStage == 1)
                {
                    v.env += attackStep * 0.45f;
                    if (v.env >= 1.0f) { v.env = 1.0f; v.envStage = 2; }
                }
                else if (v.ageSec > v.holdSec)
                {
                    v.env *= std::exp (-invSr / std::max (0.12f, releaseSec * 0.85f));
                    if (v.env < 0.0005f) { v.active = false; continue; }
                }

                const double inc = v.freqHz / currentSampleRate;
                v.phaseA += inc * 0.996;
                v.phaseB += inc * 1.004;
                v.phaseC += inc * 0.5;
                if (v.phaseA >= 1.0) v.phaseA -= 1.0;
                if (v.phaseB >= 1.0) v.phaseB -= 1.0;
                if (v.phaseC >= 1.0) v.phaseC -= 1.0;

                const float sawA = static_cast<float> (v.phaseA * 2.0 - 1.0);
                const float sawB = static_cast<float> (v.phaseB * 2.0 - 1.0);
                const float sub = std::sin (static_cast<float> (v.phaseC) * kTwoPi);
                sig = (sawA * 0.34f + sawB * 0.34f + sub * 0.32f) * v.env * v.velocity * 0.52f;
            }

            // Per-voice resonant SVF lowpass
            const float v3 = sig - v.svfIc2;
            const float v1 = svfA1 * v.svfIc1 + svfA2 * v3;
            const float v2 = v.svfIc2 + svfA2 * v.svfIc1 + svfA3 * v3;
            v.svfIc1 = sanitize (2.0f * v1 - v.svfIc1);
            v.svfIc2 = sanitize (2.0f * v2 - v.svfIc2);
            const float filtered = v2;

            const float panAng = std::clamp (v.pan + (smoothX - 0.5f) * 0.16f, 0.05f, 0.95f) * (kPi * 0.5f);
            mixL += filtered * std::cos (panAng);
            mixR += filtered * std::sin (panAng);
        }

        // Stereo Ping-Pong Delay
        const int rL = (delayWrite - delayLenL + kDelayMaxSamples) % kDelayMaxSamples;
        const int rR = (delayWrite - delayLenR + kDelayMaxSamples) % kDelayMaxSamples;
        const float dL = delayL[static_cast<size_t> (rL)];
        const float dR = delayR[static_cast<size_t> (rR)];
        const float fbDelay = 0.25f + delayMix * 0.52f;
        delayL[static_cast<size_t> (delayWrite)] = sanitize (mixL + dR * fbDelay);
        delayR[static_cast<size_t> (delayWrite)] = sanitize (mixR + dL * fbDelay);
        delayWrite = (delayWrite + 1) % kDelayMaxSamples;

        // 4-Channel Householder FDN Gravitational Halo
        fdnLfoPhase += 0.28 * static_cast<double> (invSr);
        if (fdnLfoPhase >= 1.0) fdnLfoPhase -= 1.0;

        float fdnOut[kFdnSize];
        float fdnSum = 0.0f;
        for (int c = 0; c < kFdnSize; ++c)
        {
            const int modOff = static_cast<int> (5.0f * std::sin (kTwoPi * (static_cast<float> (fdnLfoPhase) + c * 0.25f)));
            const int dSamp = std::clamp (kFdnDelays[c] + modOff, 64, kFdnMaxDelay - 4);
            const int idx = (fdnWrite[static_cast<size_t> (c)] - dSamp + kFdnMaxDelay) % kFdnMaxDelay;
            const float raw = fdnBuf[static_cast<size_t> (c)][static_cast<size_t> (idx)];
            fdnLp[static_cast<size_t> (c)] = fdnLp[static_cast<size_t> (c)] + 0.36f * (raw - fdnLp[static_cast<size_t> (c)]);
            fdnOut[c] = fdnLp[static_cast<size_t> (c)];
            fdnSum += fdnOut[c];
        }
        const float fdnFb = 0.56f + delayMix * 0.32f;
        const float inMono = (mixL + mixR) * 0.24f;
        for (int c = 0; c < kFdnSize; ++c)
        {
            const float mixed = (fdnOut[c] - 0.5f * fdnSum) * fdnFb + ((c % 2 == 0) ? mixL : mixR) * 0.22f + inMono;
            fdnBuf[static_cast<size_t> (c)][static_cast<size_t> (fdnWrite[static_cast<size_t> (c)])] = sanitize (mixed);
            fdnWrite[static_cast<size_t> (c)] = (fdnWrite[static_cast<size_t> (c)] + 1) % kFdnMaxDelay;
        }

        const float revL = (fdnOut[0] + fdnOut[2]) * 0.45f;
        const float revR = (fdnOut[1] + fdnOut[3]) * 0.45f;

        const float wetL = mixL + dL * delayMix * 0.72f + revL * (0.14f + delayMix * 0.48f);
        const float wetR = mixR + dR * delayMix * 0.72f + revR * (0.14f + delayMix * 0.48f);

        // Pass-through any live audio input softly + soft limiter + DC block
        const bool hasInput = getTotalNumInputChannels() > 0;
        const float inL = (hasInput && numCh > 0) ? outL[i] * 0.85f : 0.0f;
        const float inR = (hasInput && numCh > 1) ? outR[i] * 0.85f : (hasInput ? inL : 0.0f);
        const float sumL = std::tanh ((wetL + inL) * 0.88f);
        const float sumR = std::tanh ((wetR + inR) * 0.88f);

        const float yL = sumL - dcX1L + 0.995f * dcY1L;
        dcX1L = sumL; dcY1L = sanitize (yL);
        const float yR = sumR - dcX1R + 0.995f * dcY1R;
        dcX1R = sumR; dcY1R = sanitize (yR);

        outL[i] = yL;
        if (numCh > 1) outR[i] = yR;
        rmsAcc += 0.5f * (yL * yL + yR * yR);
    }

    int countActive = 0;
    for (const auto& v : voices) if (v.active) ++countActive;
    activeVoiceCount.store (countActive, std::memory_order_relaxed);
    outputRms.store (std::sqrt (rmsAcc / static_cast<float> (numSamples)), std::memory_order_relaxed);
}

void SayrKinetixAudioProcessor::getStateInformation (juce::MemoryBlock& destData)
{
    auto state = apvts.copyState();
    state.setProperty ("engineMode", engineMode.load(), nullptr);
    state.setProperty ("scaleIndex", scaleIndex.load(), nullptr);
    state.setProperty ("rootMidi", rootMidi.load(), nullptr);
    std::unique_ptr<juce::XmlElement> xml (state.createXml());
    copyXmlToBinary (*xml, destData);
}

void SayrKinetixAudioProcessor::setStateInformation (const void* data, int sizeInBytes)
{
    std::unique_ptr<juce::XmlElement> xml (getXmlFromBinary (data, sizeInBytes));
    if (xml && xml->hasTagName (apvts.state.getType()))
    {
        auto tree = juce::ValueTree::fromXml (*xml);
        apvts.replaceState (tree);
        if (tree.hasProperty ("engineMode")) engineMode.store (static_cast<int> (tree["engineMode"]));
        if (tree.hasProperty ("scaleIndex")) scaleIndex.store (static_cast<int> (tree["scaleIndex"]));
        if (tree.hasProperty ("rootMidi"))   rootMidi.store (static_cast<int> (tree["rootMidi"]));
    }
}

juce::AudioProcessorEditor* SayrKinetixAudioProcessor::createEditor()
{
    return new SayrKinetixAudioProcessorEditor (*this);
}

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter()
{
    return new SayrKinetixAudioProcessor();
}
