#pragma once

#include <juce_audio_processors/juce_audio_processors.h>
#include <array>
#include <atomic>

class SayrKinetixAudioProcessor final : public juce::AudioProcessor
{
public:
    static constexpr int kMaxVoices = 12;
    static constexpr int kKarplusMaxDelay = 4096;
    static constexpr int kDelayMaxSamples = 96000;
    static constexpr int kFdnSize = 4;
    static constexpr int kFdnMaxDelay = 8192;

    enum class EngineMode : int { Karplus = 0, FM = 1, Pad = 2 };

    struct Voice
    {
        bool active = false;
        int engine = 0;
        double freqHz = 220.0;
        float velocity = 0.0f;
        float pan = 0.5f;
        float env = 0.0f;
        int envStage = 0; // 0=idle, 1=attack, 2=decay/release
        float ageSec = 0.0f;
        float holdSec = 0.35f;

        // Karplus-Strong state
        std::array<float, kKarplusMaxDelay> ksBuf{};
        int ksWrite = 0;
        float ksDelaySamples = 200.0f;
        float ksLp = 0.0f;

        // FM + Pad oscillators
        double phaseA = 0.0;
        double phaseB = 0.0;
        double phaseC = 0.0;
        float modIndex = 2.0f;

        // Per-voice SVF filter
        float svfIc1 = 0.0f;
        float svfIc2 = 0.0f;
    };

    struct TriggerEvent
    {
        int noteOffset = 0;
        float velocity = 0.7f;
        float pan = 0.5f;
        float brightness = 0.5f;
        bool isMidiNote = false;
        int midiNote = 60;
    };

    SayrKinetixAudioProcessor();
    ~SayrKinetixAudioProcessor() override = default;

    void prepareToPlay (double sampleRate, int samplesPerBlock) override;
    void releaseResources() override;
    bool isBusesLayoutSupported (const BusesLayout& layouts) const override;
    void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;

    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override { return true; }

    const juce::String getName() const override { return "Sayr Kinetix"; }
    bool acceptsMidi() const override { return true; }
    bool producesMidi() const override { return true; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return 4.0; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram (int) override {}
    const juce::String getProgramName (int) override { return {}; }
    void changeProgramName (int, const juce::String&) override {}

    void getStateInformation (juce::MemoryBlock& destData) override;
    void setStateInformation (const void* data, int sizeInBytes) override;

    // UI -> DSP control API
    void setRunning (bool shouldRun);
    void setEngineMode (int mode);
    void setScaleIndex (int scaleIdx);
    void setRootMidi (int rootNote);
    void setSynthParams (float cutoffHz, float reso01, float delayMix01, float attackMs, float releaseSec, float slew01);
    void updatePhysicsMod (float x01, float y01, float speed01, float dist01, float kinetic01);
    void enqueuePhysicsTrigger (int noteOffset, float velocity, float pan, float brightness);
    void panicAllVoices();

    // Telemetry getters for UI
    bool isRunning() const { return running.load (std::memory_order_relaxed); }
    int getEngineMode() const { return engineMode.load (std::memory_order_relaxed); }
    int getScaleIndex() const { return scaleIndex.load (std::memory_order_relaxed); }
    int getRootMidi() const { return rootMidi.load (std::memory_order_relaxed); }
    int getActiveVoiceCount() const { return activeVoiceCount.load (std::memory_order_relaxed); }
    float getOutputRms() const { return outputRms.load (std::memory_order_relaxed); }
    double getLastTriggeredHz() const { return lastTriggeredHz.load (std::memory_order_relaxed); }

    float getCutoffHz() const { return paramCutoffHz.load (std::memory_order_relaxed); }
    float getReso() const { return paramReso.load (std::memory_order_relaxed); }
    float getDelayMix() const { return paramDelayMix.load (std::memory_order_relaxed); }
    float getAttackMs() const { return paramAttackMs.load (std::memory_order_relaxed); }
    float getReleaseSec() const { return paramReleaseSec.load (std::memory_order_relaxed); }
    float getSlew() const { return paramSlew.load (std::memory_order_relaxed); }

    juce::AudioProcessorValueTreeState apvts;

private:
    static juce::AudioProcessorValueTreeState::ParameterLayout createParameterLayout();
    double quantizeToScaleHz (int degreeOffset) const;
    void triggerVoiceInternal (const TriggerEvent& ev);
    float nextNoise();

    double currentSampleRate = 48000.0;
    uint32_t rngState = 0x5A7B9C1Du;

    std::atomic<bool> running { true };
    std::atomic<int> engineMode { 0 }; // 0=karplus, 1=fm, 2=pad
    std::atomic<int> scaleIndex { 3 }; // default: 24-TET neutral24
    std::atomic<int> rootMidi { 48 };  // C3

    std::atomic<float> paramCutoffHz { 3600.0f };
    std::atomic<float> paramReso { 0.28f };
    std::atomic<float> paramDelayMix { 0.28f };
    std::atomic<float> paramAttackMs { 25.0f };
    std::atomic<float> paramReleaseSec { 0.45f };
    std::atomic<float> paramSlew { 0.25f };

    std::atomic<float> modX { 0.5f };
    std::atomic<float> modY { 0.5f };
    std::atomic<float> modSpeed { 0.0f };
    std::atomic<float> modDist { 0.0f };
    std::atomic<float> modKinetic { 0.0f };

    std::atomic<int> activeVoiceCount { 0 };
    std::atomic<float> outputRms { 0.0f };
    std::atomic<double> lastTriggeredHz { 261.63 };
    std::atomic<bool> panicRequested { false };

    // Lock-free SPSC ring buffer for UI -> audio note triggers
    static constexpr int kQueueCap = 64;
    std::array<TriggerEvent, kQueueCap> triggerQueue{};
    std::atomic<int> queueWrite { 0 };
    std::atomic<int> queueRead { 0 };

    std::array<Voice, kMaxVoices> voices{};
    int nextVoiceCursor = 0;

    // Smoothed modulation state
    float smoothCutoff = 3600.0f;
    float smoothKinetic = 0.0f;
    float smoothX = 0.5f;

    // Stereo ping-pong delay
    std::array<float, kDelayMaxSamples> delayL{};
    std::array<float, kDelayMaxSamples> delayR{};
    int delayWrite = 0;

    // 4-channel Householder FDN gravitational shimmer/halo reverb
    std::array<std::array<float, kFdnMaxDelay>, kFdnSize> fdnBuf{};
    std::array<int, kFdnSize> fdnWrite{};
    std::array<float, kFdnSize> fdnLp{};
    double fdnLfoPhase = 0.0;

    // DC blocker
    float dcX1L = 0.0f, dcY1L = 0.0f;
    float dcX1R = 0.0f, dcY1R = 0.0f;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (SayrKinetixAudioProcessor)
};
