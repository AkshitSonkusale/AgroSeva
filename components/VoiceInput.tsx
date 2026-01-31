'use client';

import { useState, useEffect } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';

interface Message {
  type: 'user' | 'bot';
  text: string;
  timestamp: Date;
}

export default function VoiceInput() {  // Changed from VoiceBot
  const [messages, setMessages] = useState<Message[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [language, setLanguage] = useState<string>('en-IN');
  const [isProcessing, setIsProcessing] = useState(false);

  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();

  // Language configurations
  const languages = {
    'en-IN': { name: 'English', voice: 'en-IN', code: 'en-IN' },
    'hi-IN': { name: 'हिंदी', voice: 'hi-IN', code: 'hi-IN' },
    'te-IN': { name: 'తెలుగు', voice: 'te-IN', code: 'te-IN' },
    'ta-IN': { name: 'தமிழ்', voice: 'ta-IN', code: 'ta-IN' },
  };

  // Greeting messages
  const greetings = {
    'en-IN': 'Hello farmer! I am AgroSeva AI assistant. How can I help you today?',
    'hi-IN': 'नमस्ते किसान भाई! मैं एग्रोसेवा AI सहायक हूं। आज मैं आपकी कैसे मदद कर सकता हूं?',
    'te-IN': 'నమస్కారం రైతు గారు! నేను ఆగ్రోసేవా AI సహాయకుడిని. నేను మీకు ఎలా సహాయం చేయగలను?',
    'ta-IN': 'வணக்கம் விவசாயி! நான் அக்ரோசேவா AI உதவியாளர். இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?',
  };

  useEffect(() => {
    if (!browserSupportsSpeechRecognition) {
      alert('Your browser does not support speech recognition. Please use Chrome or Edge.');
    }
  }, [browserSupportsSpeechRecognition]);

  // Start listening
  const startListening = () => {
    resetTranscript();
    setIsListening(true);
    SpeechRecognition.startListening({
      continuous: true,
      language: language,
    });
  };

  // Stop listening and process
  const stopListening = async () => {
    SpeechRecognition.stopListening();
    setIsListening(false);

    if (transcript.trim()) {
      // Add user message
      const userMessage: Message = {
        type: 'user',
        text: transcript,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, userMessage]);

      // Get AI response
      await getAIResponse(transcript);
      resetTranscript();
    }
  };

  // Get AI response
  const getAIResponse = async (userText: string) => {
    setIsProcessing(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          language: language,
        }),
      });

      const data = await response.json();

      if (data.success) {
        const botMessage: Message = {
          type: 'bot',
          text: data.response,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, botMessage]);

        // Speak the response
        speakText(data.response);
      } else {
        throw new Error('Failed to get response');
      }
    } catch (error) {
      console.error('Error:', error);
      const errorMsg = language === 'hi-IN' 
        ? 'क्षमा करें, कुछ गड़बड़ी हुई। कृपया पुनः प्रयास करें।'
        : language === 'te-IN'
        ? 'క్షమించండి, ఏదో తప్పు జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి.'
        : language === 'ta-IN'
        ? 'மன்னிக்கவும், ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும்.'
        : 'Sorry, something went wrong. Please try again.';
      
      speakText(errorMsg);
    } finally {
      setIsProcessing(false);
    }
  };

  // Text to Speech
  const speakText = (text: string) => {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  // Stop speaking
  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  // Clear chat
  const clearChat = () => {
    setMessages([]);
    resetTranscript();
    stopSpeaking();
  };

  // Greet user
  const greetUser = () => {
    speakText(greetings[language as keyof typeof greetings]);
  };

  if (!browserSupportsSpeechRecognition) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-red-50">
        <div className="text-center p-8 bg-white rounded-lg shadow-lg">
          <p className="text-red-600 text-xl font-bold mb-4">⚠️ Browser Not Supported</p>
          <p className="text-gray-700">Please use Google Chrome or Microsoft Edge for voice features.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-green-50 to-green-100">
      {/* Header */}
      <div className="bg-green-600 text-white p-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">🌾 AgroSeva Voice Input</h1>
            <p className="text-sm text-green-100">AI-powered farming assistant</p>
          </div>
          
          {/* Language Selector */}
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-4 py-2 rounded-lg bg-white text-green-700 font-semibold"
            disabled={isListening || isSpeaking}
          >
            {Object.entries(languages).map(([code, lang]) => (
              <option key={code} value={code}>{lang.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 max-w-4xl mx-auto w-full">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎤</div>
            <p className="text-gray-600 text-lg">
              {language === 'hi-IN' && 'माइक बटन दबाएं और बोलना शुरू करें'}
              {language === 'te-IN' && 'మైక్ బటన్ నొక్కండి మరియు మాట్లాడటం ప్రారంభించండి'}
              {language === 'ta-IN' && 'மைக் பட்டனை அழுத்தி பேசத் தொடங்குங்கள்'}
              {language === 'en-IN' && 'Press the mic button and start speaking'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-4 rounded-lg shadow ${
                    msg.type === 'user'
                      ? 'bg-blue-500 text-white'
                      : 'bg-white text-gray-800'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="text-2xl">
                      {msg.type === 'user' ? '👨‍🌾' : '🤖'}
                    </span>
                    <div className="flex-1">
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      <p className="text-xs mt-2 opacity-70">
                        {msg.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Live Transcript */}
        {isListening && transcript && (
          <div className="mt-4 p-4 bg-yellow-100 border-2 border-yellow-400 rounded-lg">
            <p className="text-sm text-yellow-800 font-semibold mb-1">
              🎤 Listening...
            </p>
            <p className="text-gray-800">{transcript}</p>
          </div>
        )}

        {/* Processing Indicator */}
        {isProcessing && (
          <div className="mt-4 flex justify-center">
            <div className="bg-white p-4 rounded-lg shadow-lg flex items-center gap-3">
              <div className="animate-spin h-6 w-6 border-3 border-green-500 border-t-transparent rounded-full"></div>
              <p className="text-gray-700">Processing your question...</p>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-white border-t-2 border-green-200 p-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          {/* Main Control Buttons */}
          <div className="flex justify-center gap-4">
            {!isListening ? (
              <button
                onClick={startListening}
                disabled={isSpeaking || isProcessing}
                className="bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-bold py-4 px-8 rounded-full shadow-lg transition-all transform hover:scale-105 flex items-center gap-3"
              >
                <span className="text-2xl">🎤</span>
                <span className="text-lg">
                  {language === 'hi-IN' && 'बोलना शुरू करें'}
                  {language === 'te-IN' && 'మాట్లాడటం ప్రారంభించండి'}
                  {language === 'ta-IN' && 'பேசத் தொடங்குங்கள்'}
                  {language === 'en-IN' && 'Start Speaking'}
                </span>
              </button>
            ) : (
              <button
                onClick={stopListening}
                className="bg-red-500 hover:bg-red-600 text-white font-bold py-4 px-8 rounded-full shadow-lg transition-all transform hover:scale-105 flex items-center gap-3 animate-pulse"
              >
                <span className="text-2xl">⏹️</span>
                <span className="text-lg">
                  {language === 'hi-IN' && 'रुकें'}
                  {language === 'te-IN' && 'ఆపండి'}
                  {language === 'ta-IN' && 'நிறுத்துங்கள்'}
                  {language === 'en-IN' && 'Stop'}
                </span>
              </button>
            )}

            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 px-8 rounded-full shadow-lg transition-all flex items-center gap-3"
              >
                <span className="text-2xl">🔇</span>
                <span className="text-lg">Stop Speaking</span>
              </button>
            )}
          </div>

          {/* Secondary Buttons */}
          <div className="flex justify-center gap-3">
            <button
              onClick={greetUser}
              disabled={isListening || isSpeaking}
              className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-2 px-6 rounded-lg transition-all"
            >
              👋 Greet
            </button>
            
            <button
              onClick={clearChat}
              disabled={isListening || isSpeaking}
              className="bg-gray-500 hover:bg-gray-600 disabled:bg-gray-300 text-white font-semibold py-2 px-6 rounded-lg transition-all"
            >
              🗑️ Clear Chat
            </button>
          </div>

          {/* Status Indicators */}
          <div className="flex justify-center gap-4 text-sm">
            <div className={`px-3 py-1 rounded-full ${isListening ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'}`}>
              {isListening ? '🔴 Listening' : '⚫ Ready'}
            </div>
            <div className={`px-3 py-1 rounded-full ${isSpeaking ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
              {isSpeaking ? '🔊 Speaking' : '🔇 Silent'}
            </div>
            <div className={`px-3 py-1 rounded-full ${isProcessing ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'}`}>
              {isProcessing ? '⚙️ Processing' : '✅ Ready'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}