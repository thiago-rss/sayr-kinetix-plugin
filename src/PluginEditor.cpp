#include "PluginEditor.h"
#include "BinaryData.h"

namespace
{
std::optional<juce::WebBrowserComponent::Resource> getResourceForPath (const juce::String& url)
{
    auto path = url;
    if (path == "/" || path.isEmpty()) path = "/index.html";
    if (path.startsWith ("/")) path = path.substring (1);

    const char* data = nullptr;
    int size = 0;
    juce::String mime = "application/octet-stream";

    if (path == "index.html")
    {
        data = SayrKinetixUI::index_html;
        size = SayrKinetixUI::index_htmlSize;
        mime = "text/html; charset=utf-8";
    }
    else if (path == "styles.css")
    {
        data = SayrKinetixUI::styles_css;
        size = SayrKinetixUI::styles_cssSize;
        mime = "text/css; charset=utf-8";
    }
    else if (path == "physics-engine.js")
    {
        data = SayrKinetixUI::physicsengine_js;
        size = SayrKinetixUI::physicsengine_jsSize;
        mime = "application/javascript; charset=utf-8";
    }
    else if (path == "kinetix-canvas.js")
    {
        data = SayrKinetixUI::kinetixcanvas_js;
        size = SayrKinetixUI::kinetixcanvas_jsSize;
        mime = "application/javascript; charset=utf-8";
    }
    else if (path == "app.js")
    {
        data = SayrKinetixUI::app_js;
        size = SayrKinetixUI::app_jsSize;
        mime = "application/javascript; charset=utf-8";
    }

    if (data == nullptr || size <= 0)
        return std::nullopt;

    std::vector<std::byte> bytes (static_cast<size_t> (size));
    std::memcpy (bytes.data(), data, static_cast<size_t> (size));
    return juce::WebBrowserComponent::Resource { std::move (bytes), mime.toStdString() };
}
} // namespace

SayrKinetixAudioProcessorEditor::SayrKinetixAudioProcessorEditor (SayrKinetixAudioProcessor& p)
    : AudioProcessorEditor (&p), processorRef (p)
{
    auto options = juce::WebBrowserComponent::Options{}
        .withNativeIntegrationEnabled()
        .withResourceProvider (
            [] (const juce::String& url) { return getResourceForPath (url); },
            juce::URL { "https://sayrkinetix.local/" }.getOrigin())
        .withNativeFunction ("getState", [this] (const juce::Array<juce::var>&, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            done (buildStateObject());
        })
        .withNativeFunction ("setRunning", [this] (const juce::Array<juce::var>& args, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            if (args.size() >= 1) processorRef.setRunning (static_cast<bool> (args[0]));
            done (true);
        })
        .withNativeFunction ("setEngine", [this] (const juce::Array<juce::var>& args, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            if (args.size() >= 1) processorRef.setEngineMode (static_cast<int> (args[0]));
            done (true);
        })
        .withNativeFunction ("setScale", [this] (const juce::Array<juce::var>& args, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            if (args.size() >= 1) processorRef.setScaleIndex (static_cast<int> (args[0]));
            done (true);
        })
        .withNativeFunction ("setRoot", [this] (const juce::Array<juce::var>& args, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            if (args.size() >= 1) processorRef.setRootMidi (static_cast<int> (args[0]));
            done (true);
        })
        .withNativeFunction ("setSynthParams", [this] (const juce::Array<juce::var>& args, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            if (args.size() >= 6)
            {
                processorRef.setSynthParams (
                    static_cast<float> (args[0]),
                    static_cast<float> (args[1]),
                    static_cast<float> (args[2]),
                    static_cast<float> (args[3]),
                    static_cast<float> (args[4]),
                    static_cast<float> (args[5]));
            }
            done (true);
        })
        .withNativeFunction ("triggerNote", [this] (const juce::Array<juce::var>& args, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            if (args.size() >= 4)
            {
                processorRef.enqueuePhysicsTrigger (
                    static_cast<int> (args[0]),
                    static_cast<float> (args[1]),
                    static_cast<float> (args[2]),
                    static_cast<float> (args[3]));
            }
            done (true);
        })
        .withNativeFunction ("updateMod", [this] (const juce::Array<juce::var>& args, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            if (args.size() >= 5)
            {
                processorRef.updatePhysicsMod (
                    static_cast<float> (args[0]),
                    static_cast<float> (args[1]),
                    static_cast<float> (args[2]),
                    static_cast<float> (args[3]),
                    static_cast<float> (args[4]));
            }
            done (true);
        })
        .withNativeFunction ("panic", [this] (const juce::Array<juce::var>&, juce::WebBrowserComponent::NativeFunctionCompletion done)
        {
            processorRef.panicAllVoices();
            done (true);
        });

    webView = std::make_unique<juce::WebBrowserComponent> (options);
    addAndMakeVisible (*webView);
    webView->goToURL (juce::WebBrowserComponent::getResourceProviderRoot());

    setResizable (true, true);
    setResizeLimits (860, 620, 1800, 1200);
    setSize (1140, 760);

    startTimerHz (24);
}

SayrKinetixAudioProcessorEditor::~SayrKinetixAudioProcessorEditor()
{
    stopTimer();
}

void SayrKinetixAudioProcessorEditor::paint (juce::Graphics& g)
{
    g.fillAll (juce::Colour (0xff12100e));
}

void SayrKinetixAudioProcessorEditor::resized()
{
    if (webView) webView->setBounds (getLocalBounds());
}

juce::var SayrKinetixAudioProcessorEditor::buildStateObject() const
{
    auto* obj = new juce::DynamicObject();
    obj->setProperty ("running", processorRef.isRunning());
    obj->setProperty ("engine", processorRef.getEngineMode());
    obj->setProperty ("scale", processorRef.getScaleIndex());
    obj->setProperty ("root", processorRef.getRootMidi());
    obj->setProperty ("voices", processorRef.getActiveVoiceCount());
    obj->setProperty ("rms", processorRef.getOutputRms());
    obj->setProperty ("lastHz", processorRef.getLastTriggeredHz());
    obj->setProperty ("cutoff", processorRef.getCutoffHz());
    obj->setProperty ("reso", processorRef.getReso());
    obj->setProperty ("delayMix", processorRef.getDelayMix());
    obj->setProperty ("attackMs", processorRef.getAttackMs());
    obj->setProperty ("releaseSec", processorRef.getReleaseSec());
    obj->setProperty ("slew", processorRef.getSlew());
    return juce::var (obj);
}

void SayrKinetixAudioProcessorEditor::timerCallback()
{
    if (! webView) return;
    webView->emitEventIfBrowserIsVisible ("kinetixTelemetry", buildStateObject());
}
