// Dashboard with Emotion Detection, Voice Chat, and AI Chatbot
let currentUser = null;
let currentEmotion = 'neutral';
let emotionHistory = [];
let isListening = false;
let recognition = null;
let synthesis = window.speechSynthesis;

// Emotion to emoji mapping
const emotionEmojis = {
    happy: '😊',
    sad: '😢',
    angry: '😠',
    fearful: '😨',
    disgusted: '🤢',
    surprised: '😲',
    neutral: '😐'
};

// Check authentication
const isLoggedIn = localStorage.getItem('isLoggedIn');
if (isLoggedIn !== 'true') {
    window.location.href = 'login.html';
} else {
    currentUser = JSON.parse(localStorage.getItem('currentUser'));
    document.getElementById('userName').textContent = currentUser.name || 'User';
    
    // Initialize everything
    initializeCamera();
    initializeChat();
    initializeVoice();
    setupEventListeners();
    loadChatHistory();
}

// Logout functionality
document.getElementById('logoutBtn')?.addEventListener('click', async (e) => {
    e.preventDefault();
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
});

// Initialize Camera and Emotion Detection
async function initializeCamera() {
    const video = document.getElementById('video');
    const overlay = document.getElementById('overlay');
    
    try {
        // Request camera access
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 320, height: 240 } 
        });
        video.srcObject = stream;
        
        // Load face-api models
        await loadFaceApiModels();
        
        // Start emotion detection
        startEmotionDetection();
        
    } catch (error) {
        console.error('Camera error:', error);
        alert('Camera access denied. Emotion detection will not work.');
    }
}

// Load face-api.js models
async function loadFaceApiModels() {
    const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
    
    try {
        console.log('Loading face detection models...');
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);
        console.log('✅ Face detection models loaded successfully');
        return true;
    } catch (error) {
        console.error('❌ Model loading error:', error);
        // Try alternative CDN
        try {
            const ALT_MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models/';
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(ALT_MODEL_URL),
                faceapi.nets.faceExpressionNet.loadFromUri(ALT_MODEL_URL)
            ]);
            console.log('✅ Face detection models loaded from alternative CDN');
            return true;
        } catch (altError) {
            console.error('❌ Alternative CDN also failed:', altError);
            alert('Could not load emotion detection models. Emotion detection may not work properly.');
            return false;
        }
    }
}

// Start real-time emotion detection
function startEmotionDetection() {
    const video = document.getElementById('video');
    
    // Use smaller interval for more responsive detection
    setInterval(async () => {
        if (video.readyState === 4) {
            try {
                // Use optimized options for better detection
                const detections = await faceapi
                    .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({
                        inputSize: 224,  // Smaller size for faster detection
                        scoreThreshold: 0.5  // Lower threshold to detect faces more easily
                    }))
                    .withFaceExpressions();
                
                if (detections && detections.expressions) {
                    const expressions = detections.expressions;
                    
                    // Get the dominant emotion
                    let maxEmotion = 'neutral';
                    let maxValue = 0;
                    
                    for (const [emotion, value] of Object.entries(expressions)) {
                        if (value > maxValue) {
                            maxValue = value;
                            maxEmotion = emotion;
                        }
                    }
                    
                    // Only update if confidence is above 30%
                    if (maxValue > 0.3) {
                        console.log(`Detected: ${maxEmotion} (${(maxValue * 100).toFixed(1)}%)`);
                        updateEmotion(maxEmotion, maxValue);
                        
                        // Save emotion log every 5 seconds (not every detection)
                        if (!window.lastEmotionSave || Date.now() - window.lastEmotionSave > 5000) {
                            saveEmotionLog(maxEmotion, maxValue);
                            window.lastEmotionSave = Date.now();
                        }
                    }
                } else {
                    // No face detected - show neutral
                    if (currentEmotion !== 'neutral') {
                        console.log('No face detected, setting to neutral');
                        updateEmotion('neutral', 1.0);
                    }
                }
            } catch (error) {
                console.error('Detection error:', error);
            }
        }
    }, 200); // Check every 200ms for smoother updates
}

// Update emotion display
function updateEmotion(emotion, confidence) {
    currentEmotion = emotion;
    emotionHistory.push({ emotion, timestamp: Date.now() });
    
    // Keep only last 10 emotions
    if (emotionHistory.length > 10) {
        emotionHistory.shift();
    }
    
    // Update UI
    const emotionIcon = document.getElementById('emotionIcon');
    const emotionText = document.getElementById('emotionText');
    const emotionBadge = document.getElementById('emotionBadge');
    const currentEmotionDisplay = document.getElementById('currentEmotion');
    
    emotionIcon.textContent = emotionEmojis[emotion] || '😐';
    emotionText.textContent = emotion.charAt(0).toUpperCase() + emotion.slice(1);
    
    // Show confidence percentage
    if (currentEmotionDisplay) {
        currentEmotionDisplay.textContent = `${emotion.charAt(0).toUpperCase() + emotion.slice(1)} (${(confidence * 100).toFixed(0)}% confidence)`;
    }
    
    // Update badge color based on emotion
    emotionBadge.style.background = getEmotionColor(emotion);
    
    // Add pulsing animation when emotion changes
    emotionBadge.style.animation = 'none';
    setTimeout(() => {
        emotionBadge.style.animation = 'pulse 0.5s ease';
    }, 10);
}

// Get color for emotion
function getEmotionColor(emotion) {
    const colors = {
        happy: 'linear-gradient(45deg, #10b981, #34d399)',
        sad: 'linear-gradient(45deg, #3b82f6, #60a5fa)',
        angry: 'linear-gradient(45deg, #ef4444, #f87171)',
        fearful: 'linear-gradient(45deg, #f59e0b, #fbbf24)',
        disgusted: 'linear-gradient(45deg, #8b5cf6, #a78bfa)',
        surprised: 'linear-gradient(45deg, #ec4899, #f472b6)',
        neutral: 'linear-gradient(45deg, #6b7280, #9ca3af)'
    };
    return colors[emotion] || colors.neutral;
}

// Save emotion log to localStorage
async function saveEmotionLog(emotion, confidence) {
    if (!currentUser) return;
    
    try {
        const emotionLogs = JSON.parse(localStorage.getItem('emotionLogs') || '[]');
        emotionLogs.push({
            userId: currentUser.id,
            emotion,
            confidence,
            timestamp: new Date().toISOString()
        });
        localStorage.setItem('emotionLogs', JSON.stringify(emotionLogs));
    } catch (error) {
        console.error('Error saving emotion:', error);
    }
}

// Initialize Chat
function initializeChat() {
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = ''; // Clear any existing messages
}

// Load chat history
async function loadChatHistory() {
    if (!currentUser) return;
    
    try {
        const chatLogs = JSON.parse(localStorage.getItem('chatLogs') || '[]');
        const userChats = chatLogs.filter(chat => chat.userId === currentUser.id);
        
        if (userChats.length > 0) {
            userChats.slice(-10).forEach(chat => {
                addMessage(chat.message, 'user', false);
                addMessage(chat.response, 'bot', chat.emotion);
            });
        }
    } catch (error) {
        console.error('Error loading chat history:', error);
    }
}

// Initialize Voice Recognition
function initializeVoice() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            document.getElementById('chatInput').value = transcript;
            sendMessage();
        };
        
        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            stopListening();
        };
        
        recognition.onend = () => {
            stopListening();
        };
    } else {
        console.warn('Speech recognition not supported');
    }
}

// Setup event listeners
function setupEventListeners() {
    // Send message on Enter key
    document.getElementById('chatInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // Send button
    document.getElementById('sendBtn').addEventListener('click', sendMessage);
    
    // Voice button
    document.getElementById('voiceBtn').addEventListener('click', toggleVoice);
    
    // Floating camera drag
    makeDraggable(document.getElementById('floatingCamera'));
    
    // Minimize camera
    document.getElementById('minimizeBtn').addEventListener('click', () => {
        document.getElementById('floatingCamera').classList.toggle('minimized');
    });
}

// Send message
async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message
    addMessage(message, 'user');
    input.value = '';
    
    // Show loading
    const loadingMsg = addMessage('Thinking...', 'bot');
    
    try {
        // Simple emotion-based chatbot responses
        const response = getEmotionAwareResponse(message, currentEmotion);
        
        // Remove loading message
        loadingMsg.remove();
        
        // Add bot response
        addMessage(response, 'bot', currentEmotion);
        
        // Save to localStorage
        const chatLogs = JSON.parse(localStorage.getItem('chatLogs') || '[]');
        chatLogs.push({
            userId: currentUser.id,
            message,
            response,
            emotion: currentEmotion,
            timestamp: new Date().toISOString()
        });
        localStorage.setItem('chatLogs', JSON.stringify(chatLogs));
        
        // Speak response if enabled
        const voiceEnabled = localStorage.getItem('voiceResponses') !== 'false';
        if (voiceEnabled) {
            speak(response);
        }
        
    } catch (error) {
        console.error('Chat error:', error);
        loadingMsg.remove();
        addMessage('Sorry, I encountered an error. Please try again.', 'bot');
    }
}

// Simple emotion-aware chatbot
// COMPREHENSIVE EMOTION-AWARE CHATBOT WITH EXTENSIVE TRAINING
// This file contains the enhanced chatbot function

function getEmotionAwareResponse(message, emotion) {
    const messageLower = message.toLowerCase();
    
    // EXTENSIVE RESPONSE DATABASE - Organized by emotion and context
    const responseDatabase = {
        sad: {
            general: [
                "I can see you're feeling down. I'm here for you, and your feelings are completely valid. What's been troubling you?",
                "It's okay to feel sad. These emotions show you're human and you care deeply. I'm here to support you through this.",
                "I understand you're going through a tough time. Remember, difficult feelings are temporary, even when they don't feel that way. What's weighing on your mind?",
                "Your sadness matters, and so do you. Take a moment to breathe. You don't have to face this alone - I'm right here with you.",
                "Sometimes we need to sit with our feelings before we can move forward, and that's perfectly okay. I'm here to sit with you through this.",
                "I hear the pain in your words. It takes real courage to acknowledge when we're struggling. That's actually a sign of strength, not weakness.",
                "Difficult times don't last forever, even when they feel overwhelming. Let's take this one moment at a time. What feels hardest right now?",
                "You're doing better than you think, even though it doesn't feel that way. Just getting through today while feeling this way shows incredible resilience."
            ],
            support: [
                "Would you like to try a gentle breathing exercise? Sometimes that helps when emotions feel overwhelming. We can do it together.",
                "What usually helps you feel even a tiny bit better? Sometimes the smallest things - a cup of tea, a favorite song - can create a small opening.",
                "Have you been able to talk to someone you trust about this? Sometimes connection, even small moments of it, can help lighten the load.",
                "Are you taking care of your basic needs? I know it sounds simple, but rest, food, and water matter more than we realize when we're struggling."
            ],
            validation: [
                "Everything you're feeling right now is valid. There's no 'wrong' way to feel. Your emotions make sense given what you're experiencing.",
                "You're not being 'too sensitive' or 'overreacting.' Your feelings are real and they matter. I believe you.",
                "It's okay if you're not okay right now. You don't have to pretend to be strong all the time. Vulnerability takes courage."
            ]
        },
        
        fearful: {
            general: [
                "I can sense you're feeling anxious. Let's take this moment together. Remember, you're safe right here, right now.",
                "Anxiety can feel so overwhelming, but you're not alone in this. I'm here to help you find your ground again.",
                "When anxiety rises, try this with me: Take a slow breath in for 4 counts... hold for 4... breathe out for 6. That longer exhale activates your calm response.",
                "Fear is your brain trying to protect you, but sometimes it overreacts to situations that aren't actually dangerous. You're safe in this moment.",
                "Your anxious feelings are real and valid, but they don't always reflect reality. Let's look at what's actually true right now.",
                "Anxiety loves to catastrophize and tell scary stories about the future. But right now, in this present moment, you're okay. Can you feel that?",
                "Let's try grounding together: Tell me 5 things you can see around you right now. This brings us back to the present.",
                "Remember: feelings aren't facts. Your anxiety is loud and convincing, but it's not always accurate about what's real or likely to happen."
            ],
            panic: [
                "If you're feeling panicky, I want you to know: panic attacks are frightening but they're not dangerous. This feeling will pass, I promise.",
                "Focus on making your exhale longer than your inhale. Breathe in for 4... breathe out for 6. This tells your body it's safe.",
                "Ground yourself right now: Press your feet firmly into the floor. Feel the chair or surface supporting you. You are physically safe.",
                "Tell yourself: 'I am safe. This is anxiety, not danger. This feeling will pass.' Say it out loud if you can."
            ],
            social: [
                "Social anxiety is so tough. Here's a secret: most people are too worried about themselves to judge you as harshly as you fear.",
                "Before social situations, try this: Take 3 deep breaths, remind yourself of one thing you're good at, and remember that awkward moments happen to everyone.",
                "The anxiety often feels worse beforehand than the actual event. Once you're there, your brain usually realizes it's not as scary as it predicted.",
                "You don't have to be perfect or impressive. Being genuine and kind matters so much more than being flawless. People connect with authenticity."
            ],
            worry: [
                "That 'what if' thinking is anxiety's favorite trick. Try asking yourself: what's actually happening right now? What do I know for sure?",
                "Ask yourself: Is this worry about something I can control? If yes, what's one small action I can take? If no, can I practice letting it go, just for now?",
                "Try this: set aside 15 minutes as 'worry time.' When anxious thoughts come up outside that time, tell yourself 'I'll think about that during worry time.' It sounds silly but it works!",
                "Challenge the worry with evidence: What proof do I have that this fear is true? What evidence suggests it might not happen? Our worries are rarely as accurate as they feel."
            ]
        },
        
        angry: {
            general: [
                "I can sense your frustration, and it's completely valid. Your anger is telling you that something matters to you - that's actually important information.",
                "Feeling angry is natural and okay. It's what we do with that anger that makes the difference. Want to talk about what triggered this?",
                "Take a breath if you need one. Anger can cloud our thinking, but you're in control of how you choose to respond. What happened?",
                "What you're feeling makes sense. Let's channel this energy in a way that helps you feel heard rather than causing more problems.",
                "Anger often masks other feelings like hurt, disappointment, or fear. What do you think might be underneath the anger for you?",
                "It's absolutely okay to be mad. The question is: what do you actually need right now? To be heard? To solve something? To feel validated?",
                "Your frustration is understandable given the situation. Now, how can we move forward in a way that actually helps you?"
            ],
            techniques: [
                "Try this: Count to 10 slowly while breathing deeply, or step away for a few minutes. Physical distance can create emotional distance and help you think clearer.",
                "Physical activity can help process anger really effectively. Can you go for a walk, do some jumping jacks, or find another way to move your body?",
                "Writing down what you're angry about can help. Sometimes getting it out on paper helps us see the situation more clearly.",
                "Ask yourself: Will this matter in a week? A month? A year? Sometimes perspective helps us choose our battles wisely."
            ],
            conflict: [
                "In conflicts, try speaking from 'I feel...' rather than 'You always...' It keeps communication open instead of making people defensive.",
                "Taking a break during heated moments isn't giving up or avoiding - it's being smart about finding real solutions instead of just venting.",
                "What outcome would actually make you feel better? Focus on that goal rather than on just expressing anger. What do you really need here?",
                "Remember: you can be right and still choose kindness. Sometimes that's actually more powerful and gets better results."
            ]
        },
        
        happy: {
            general: [
                "I love seeing you in such good spirits! Your positive energy is wonderful. What's bringing you this joy?",
                "That's fantastic! This happiness you're feeling? You deserve it. Celebrate it fully. What's going well?",
                "I'm so happy for you! This positive energy is exactly what you need. Soak it in and remember how this feels.",
                "Your happiness is genuinely contagious! Hold onto this feeling. What specifically is making you feel so good?",
                "That's amazing! Don't forget to give yourself credit for whatever led to this positive feeling. You played a part in creating this.",
                "Keep riding this wave of positivity! You've earned every moment of feeling good. Enjoy it without guilt.",
                "This is what we work toward - moments exactly like this one. You've gotten here, and that's beautiful.",
                "Take a mental snapshot of how you feel right now. You can return to this memory when you need a boost later."
            ],
            encouragement: [
                "This is proof that good things happen, and you deserve them! Keep being yourself - whatever you're doing is working!",
                "Your positive attitude is truly your superpower. Never underestimate the impact it has on your life and the people around you.",
                "Moments like these remind us that life has so much beauty in it. Enjoy every second of this feeling!",
                "You're doing great! This happiness comes from within you - own it, be proud of it, and let yourself fully feel it!"
            ],
            gratitude: [
                "This is a perfect time to practice gratitude. What else in your life is going well right now?",
                "When we feel good, it's powerful to acknowledge what got us here. What do you think helped create this positive moment?",
                "What are you most grateful for right now? Gratitude amplifies happiness - it's like a multiplier for good feelings."
            ]
        },
        
        neutral: {
            general: [
                "I'm here for whatever you need - whether it's to talk through something specific or just have a conversation. What's on your mind?",
                "How has your day been going so far? I'm genuinely interested and here to listen to whatever you'd like to share.",
                "What's been happening with you lately? I'm all ears and ready to listen without judgment.",
                "Is there anything specific you'd like to talk about today, or should we just see where the conversation goes?",
                "I'm here to support you with whatever you're experiencing or thinking about. Where would you like to start?",
                "Sometimes it helps just to talk things out, even when we're not sure what we need. What's taking up space in your mind?",
                "Feel free to share anything - there's no judgment here, only support and understanding. I'm listening."
            ],
            checkIn: [
                "How are you really doing? Not just 'fine' - how are you actually feeling underneath?",
                "What's one thing that would make today feel better or easier for you?",
                "Is there anything weighing on you that you'd like to talk through or get off your chest?",
                "What's taking up most of your mental energy right now? What are you thinking about most?"
            ]
        },
        
        surprised: {
            general: [
                "You look surprised! Something unexpected just happened? Tell me about it - I'm curious!",
                "Whoa! I can see something caught you off guard. Whether it's good news or challenging news, want to talk it through?",
                "Surprises can really throw us off balance for a moment. Take a breath and process. What's going on?",
                "Whether this surprise is positive or negative, your reaction is completely valid. How are you feeling about what happened?",
                "Unexpected things can be a lot to handle in the moment. I'm here to help you make sense of it. What happened?",
                "Life has a way of surprising us when we least expect it. The question now is: how do we respond? Let's figure this out together."
            ]
        },
        
        disgusted: {
            general: [
                "I can see something is really bothering you. That strong reaction tells me something crossed a line for you. What happened?",
                "Something doesn't sit right with you, and that's important to pay attention to. Your gut reaction matters. Want to talk about it?",
                "That reaction is your mind and body protecting you - telling you something violated your values or boundaries. What triggered this feeling?",
                "Strong negative reactions often mean something crossed a line that's important to you. That feeling is valid. What specifically happened?",
                "Your discomfort and disgust are real and valid. What about this situation is causing such a strong reaction?",
                "When something disgusts us, it's often about our core values being violated. What value or principle feels crossed here?"
            ]
        }
    };
    
    // COMPREHENSIVE KEYWORD RESPONSES
    const keywordResponses = {
        // Crisis keywords
        "suicid": "I'm really concerned about you. Please reach out for immediate help: National Suicide Prevention Lifeline: 988 or 1-800-273-8255. You can also text 'HELLO' to 741741. Your life has value and help is available right now.",
        "kill myself": "Please reach out for help immediately: Call 988 (Suicide & Crisis Lifeline) or 1-800-273-8255. You can also text 'HELLO' to 741741. What you're feeling is temporary, and support is available.",
        "end it all": "I'm very concerned. Please contact a crisis helpline now: 988 or 1-800-273-8255. You can also text 741741. These feelings can get better with help, and you deserve that support.",
        "want to die": "Please get help right now: Call 988 (Suicide & Crisis Lifeline) or text 'HELLO' to 741741. What you're experiencing is serious, but it's also treatable. You don't have to feel this way forever.",
        
        // Self-harm keywords
        "harm myself": "Your safety is important. If you're thinking of harming yourself, please contact emergency services (911) or a crisis helpline (988 or text 741741). Let's find you immediate support.",
        "cut myself": "Please reach out for help: Call 988 or text 741741. Self-harm is a sign you're struggling with overwhelming feelings, and there are better ways to cope. You deserve support.",
        "hurt myself": "I'm worried about your safety. Please contact a crisis line: 988 or text 741741. There are healthier ways to manage these intense feelings, and people who can help you find them.",
        
        // Mental health keywords
        "depress": "I hear that you're struggling with depression. While I can offer support here, please also consider reaching out to a mental health professional. You don't have to face this alone. Would you like some immediate coping strategies?",
        "anxiety": "Anxiety is really tough. For immediate relief, try: deep breathing (in for 4, out for 6), grounding techniques (5-4-3-2-1), or challenging worried thoughts. What aspect of anxiety is hardest for you right now?",
        "panic attack": "Panic attacks are frightening but not dangerous. Right now, focus on breathing: inhale for 4, hold for 4, exhale for 6. Feel your feet on the ground. Tell yourself: 'This is anxiety, not danger. It will pass.' Can you try that?",
        "overwhelm": "Feeling overwhelmed means you're dealing with too much. Let's break it down: What's the ONE most urgent thing? Everything else can wait. One thing at a time. What needs your attention first?",
        "stress": "Stress builds when we have too much to handle. Three questions: 1) What's one thing you could take off your plate? 2) What's one thing you could delegate? 3) What would help you relax for even 10 minutes?",
        
        // Social anxiety specific
        "social anxiety": "Social anxiety is so common. Remember: most people are focused on themselves, not judging you. Tips: 1) Challenge negative predictions, 2) Focus outward on others, 3) Start small, 4) Be self-compassionate. Which area do you want to work on?",
        "awkward": "Awkward moments happen to literally everyone! They feel huge to us but others barely remember them. Give yourself permission to be imperfect - that's being human, and it's actually more relatable than being perfect.",
        "embarrass": "Embarrassment feels intense but it fades fast. What feels mortifying today will be a funny story someday. Everyone has embarrassing moments - it means you're putting yourself out there, which takes courage.",
        "judg": "The fear of being judged is universal. Here's the truth: people are usually too busy worrying about themselves to judge you as much as you fear. And anyone who does judge harshly? That says more about them than you.",
        
        // Positive keywords
        "thank": "You're so welcome! I'm genuinely glad I could help. Remember, reaching out and talking about how you feel is a sign of strength. Come back anytime you need support.",
        "grateful": "That's beautiful that you're feeling grateful! Gratitude is one of the most powerful tools for wellbeing. What else in your life are you appreciating today?",
        "excit": "That excitement is fantastic! Let yourself fully enjoy and feel this anticipation. What are you looking forward to?",
        "proud": "You absolutely should be proud! Acknowledging your accomplishments is so important. What did you do or overcome to earn this feeling?",
        
        // Support-seeking keywords
        "help me": "I'm here to help. For anxiety specifically: 1) Breathing exercises (4-6-8 breathing), 2) Grounding (5-4-3-2-1 technique), 3) Challenging anxious thoughts, 4) Self-compassion, 5) Taking small steps. What would help most right now?",
        "what should i do": "That depends on what you're facing. Can you tell me more about the situation? In general: 1) Break it into smaller steps, 2) Start with what you can control, 3) Ask for support if needed, 4) Be patient with yourself. What's the situation?",
        "advice": "I'm happy to share strategies. For managing anxiety: deep breathing, progressive muscle relaxation, challenging thoughts, grounding techniques, limiting caffeine, regular sleep, exercise, and self-compassion. Which area interests you?",
        "tips": "Key tips for managing social anxiety: 1) Start small (brief interactions), 2) Challenge predictions (usually wrong), 3) Focus outward (on others, not yourself), 4) Practice self-compassion (treat yourself like a friend), 5) Celebrate small wins. Want details on any of these?",
        
        // Coping strategies
        "breath": "Great instinct! Try box breathing: Breathe in for 4, hold for 4, out for 4, hold for 4. Or try 4-7-8: in for 4, hold for 7, out for 8. Or triangle breathing: in for 4, hold for 4, out for 4. Which appeals to you?",
        "meditat": "Meditation is powerful! Even 5 minutes helps. Try this: Sit comfortably, close your eyes, focus on your breath. When your mind wanders (it will!), gently bring it back. No judgment, just practice. Want guided meditation suggestions?",
        "exercise": "Physical activity is amazing for mental health! It reduces stress hormones and releases endorphins. Even a 10-minute walk helps. What kind of movement feels good to you? Walking, dancing, yoga, sports?",
        "sleep": "Sleep is crucial! Poor sleep makes everything harder. Tips: consistent bedtime, no screens 1 hour before bed, cool dark room, no caffeine after 2pm, wind-down routine. How has your sleep been?",
        
        // Specific situations
        "lonely": "Loneliness is genuinely painful. Remember: being alone and being lonely are different things. Quality connections matter more than quantity. Could you reach out to one person today? Even a text or quick call counts.",
        "friend": "Friendships are vital for wellbeing. Quality over quantity always - a few close friends beat many superficial ones. How are your friendships feeling? What would make them more fulfilling?",
        "work stress": "Work stress is so real. Remember: you're a person first, worker second. Your worth isn't determined by productivity. What boundaries could help protect your wellbeing? What can wait or be delegated?",
        "school": "School pressure is intense. Break big projects into tiny steps. Ask for help when you need it. Remember: grades don't define your worth or predict your future happiness. What's most stressful right now?",
        "exam": "Test anxiety is super common. Strategies: 1) Study in short bursts with breaks, 2) Get good sleep, 3) Eat well before the test, 4) Arrive early, 5) Deep breaths before starting, 6) Remember you're more than any grade. You've got this!",
        
        // Endings
        "bye": "Take care of yourself! Remember: you're stronger and more capable than you think. Support is always here when you need it. Come back anytime.",
        "goodbye": "Before you go, remember: be kind to yourself today. You're doing better than you realize. I'm here whenever you need to talk. Take good care!",
        "thanks": "You're very welcome! I'm glad our conversation helped. Remember what we talked about, and know you can come back anytime. You've got this!"
    };
    
    // Check for crisis keywords first (highest priority)
    const crisisKeywords = ["suicid", "kill myself", "end it all", "want to die", "harm myself", "cut myself", "hurt myself"];
    for (const keyword of crisisKeywords) {
        if (messageLower.includes(keyword)) {
            return keywordResponses[keyword];
        }
    }
    
    // Check for other specific keywords
    for (const [keyword, response] of Object.entries(keywordResponses)) {
        if (messageLower.includes(keyword)) {
            return response;
        }
    }
    
    // Check for question patterns
    if (messageLower.includes('how do i') || messageLower.includes('how can i') || messageLower.includes('how to')) {
        return "That's a great question! For social anxiety, key strategies are: 1) Challenge worried thoughts with evidence, 2) Start with small social exposures, 3) Focus outward on others instead of inward on yourself, 4) Practice self-compassion when it's hard, 5) Remember anxiety lies about danger levels. Which area would help you most?";
    }
    
    if (messageLower.includes('why do i') || messageLower.includes('why am i') || messageLower.includes('why can')) {
        return "Those 'why' questions can be so frustrating. Anxiety often doesn't have one clear reason - it's often a combination of brain chemistry, learned patterns, and circumstances. What matters more than 'why' is: what can we do about it? What would help you feel even slightly better right now?";
    }
    
    if (messageLower.includes('what if')) {
        return "'What if' thinking is anxiety's favorite game, and it's really convincing! Here's the thing: most 'what ifs' never actually happen. Try asking 'What is?' instead. What's actually true and real in this present moment? Ground yourself in now, not hypothetical future scenarios.";
    }
    
    if (messageLower.includes('nobody') || messageLower.includes('no one')) {
        return "I hear how alone you feel. That 'nobody cares' or 'no one understands' feeling is part of depression and isolation. But here's the truth: you matter, and people do care, even if it doesn't feel that way. I care. You reached out here, which shows you have hope somewhere. What would help you feel less alone?";
    }
    
    // Get emotion-specific responses
    const emotionResponses = responseDatabase[emotion] || responseDatabase.neutral;
    
    // Check for greetings
    if (messageLower.match(/^(hello|hi|hey|good morning|good afternoon|good evening)/)) {
        const greetingResponses = {
            sad: "I can see you're going through a tough time. I'm here for you. What's been troubling you?",
            fearful: "I notice you seem anxious. Take a breath with me. You're safe here. What's on your mind?",
            angry: "I can sense some frustration. It's okay to feel that way. Want to talk about what's bothering you?",
            happy: "I love your positive energy! What's making you feel so good today?",
            surprised: "You look surprised! Something unexpected happen? Tell me about it!",
            disgusted: "I can see something's really bothering you. What's going on?",
            neutral: "Hello! How are you feeling today? I'm here to listen and support you."
        };
        return greetingResponses[emotion] || greetingResponses.neutral;
    }
    
    // Return context-appropriate response from emotion database
    const allResponses = [];
    for (const category of Object.values(emotionResponses)) {
        if (Array.isArray(category)) {
            allResponses.push(...category);
        }
    }
    
    return allResponses[Math.floor(Math.random() * allResponses.length)];
}

// Add message to chat
function addMessage(text, sender, emotion = null) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = sender === 'user' ? '👤' : '🤖';
    
    const content = document.createElement('div');
    content.className = 'message-content';
    content.textContent = text;
    
    if (sender === 'bot' && emotion) {
        const emotionTag = document.createElement('div');
        emotionTag.className = 'message-emotion';
        emotionTag.textContent = `${emotionEmojis[emotion]} ${emotion}`;
        content.appendChild(emotionTag);
    }
    
    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    content.appendChild(time);
    
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
    chatMessages.appendChild(messageDiv);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    return messageDiv;
}

// Text-to-Speech
function speak(text) {
    if (synthesis.speaking) {
        synthesis.cancel();
    }
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    
    synthesis.speak(utterance);
}

// Toggle voice input
function toggleVoice() {
    if (isListening) {
        stopListening();
    } else {
        startListening();
    }
}

// Start listening
function startListening() {
    if (!recognition) {
        alert('Voice recognition not supported in your browser');
        return;
    }
    
    isListening = true;
    document.getElementById('voiceBtn').classList.add('listening');
    recognition.start();
}

// Stop listening
function stopListening() {
    isListening = false;
    document.getElementById('voiceBtn').classList.remove('listening');
    if (recognition) {
        recognition.stop();
    }
}

// Make floating camera draggable
function makeDraggable(element) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    const header = document.getElementById('cameraHeader');
    
    header.onmousedown = dragMouseDown;
    
    function dragMouseDown(e) {
        e.preventDefault();
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }
    
    function elementDrag(e) {
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        element.style.top = (element.offsetTop - pos2) + "px";
        element.style.left = (element.offsetLeft - pos1) + "px";
        element.style.right = "auto";
    }
    
    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
    }
}
