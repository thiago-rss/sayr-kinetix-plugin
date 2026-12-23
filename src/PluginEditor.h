#pragma once

#include <juce_gui_extra/juce_gui_extra.h>
#include "PluginProcessor.h"

class SayrKinetixAudioProcessorEditor final : public juce::AudioProcessorEditor,
                                              private juce::Timer
{
public:
    explicit SayrKinetixAudioProcessorEditor (SayrKinetixAudioProcessor&);
    ~SayrKinetixAudioProcessorEditor() override;

    void paint (juce::Graphics&) override;
    void resized() override;

private:
    void timerCallback() override;
    juce::var buildStateObject() const;

    SayrKinetixAudioProcessor& processorRef;
    std::unique_ptr<juce::WebBrowserComponent> webView;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (SayrKinetixAudioProcessorEditor)
};
