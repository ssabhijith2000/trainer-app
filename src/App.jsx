import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BellRing,
  ChevronLeft,
  Dumbbell,
  Flame,
  History,
  Home,
  LogOut,
  MessageCircle,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  ShieldAlert,
  Sparkles,
  User,
  UserRoundCheck,
  Volume2,
  VolumeX,
} from 'lucide-react'
import './App.css'

const QUOTES = {
  morning: [
    'Sun’s up, mindset up. Move with intent today.',
    'Every rep before 9 AM counts double. Let’s work.',
    'Fuel your day with disciplined movement.',
  ],
  afternoon: [
    'Power through the midday dip—momentum loves company.',
    'Your second wind is waiting in the next set.',
    'Consistency under pressure builds legends.',
  ],
  evening: [
    'Close the day stronger than you started.',
    'Night grind builds the unstoppable.',
    'Recovery starts after you earn it. Finish hard.',
  ],
}

const PAST_WORKOUTS = [
  {
    id: 1,
    title: 'HIIT Torch',
    type: 'Cardio',
    date: '2025-11-18',
    durationMinutes: 28,
    calories: 315,
  },
  {
    id: 2,
    title: 'Push Power',
    type: 'Strength',
    date: '2025-11-17',
    durationMinutes: 42,
    calories: 410,
  },
  {
    id: 3,
    title: 'Core Stability',
    type: 'Strength',
    date: '2025-11-16',
    durationMinutes: 35,
    calories: 260,
  },
  {
    id: 4,
    title: 'MetCon Ride',
    type: 'Cardio',
    date: '2025-11-14',
    durationMinutes: 30,
    calories: 330,
  },
  {
    id: 5,
    title: 'Leg Forge',
    type: 'Strength',
    date: '2025-11-12',
    durationMinutes: 48,
    calories: 455,
  },
  {
    id: 6,
    title: 'Endurance Flow',
    type: 'Cardio',
    date: '2025-11-10',
    durationMinutes: 50,
    calories: 380,
  },
  {
    id: 7,
    title: 'Upper Ignite',
    type: 'Strength',
    date: '2025-11-08',
    durationMinutes: 40,
    calories: 390,
  },
]

const DEFAULT_PROFILE = {
  name: '',
  age: '',
  weight: '',
  gender: '',
  phone: '',
  emergencyContact: '',
  level: 'Beginner',
  location: 'Home',
  objective: 'Weight Loss',
}

const COACHES = [
  {
    id: 'alex',
    name: 'Coach Alex',
    tag: 'Balanced',
    description: 'Professional, steady pacing, motivational but calm.',
    voiceSettings: { rate: 1, pitch: 1 },
    personaPrompt:
      'You are Coach Alex, a balanced, professional fitness coach. Encourage with data-driven cues and keep a steady cadence.',
    voiceId: 'EXAVITQu4vr4xnSDxMaL',
  },
  {
    id: 'rex',
    name: 'Iron Rex',
    tag: 'Beast',
    description: 'Drill-sergeant intensity, fast cadence, low tone.',
    voiceSettings: { rate: 1.2, pitch: 0.8 },
    personaPrompt:
      'You are Iron Rex, an intense drill-sergeant style coach. Be fiery, urgent, concise, and relentless yet safe.',
    voiceId: 'pqHfZKP75mmZ7rRAAz37',
  },
  {
    id: 'sarah',
    name: 'Coach Sarah',
    tag: 'Compassion',
    description: 'Gentle, supportive, higher pitch with empathy.',
    voiceSettings: { rate: 0.9, pitch: 1.1 },
    personaPrompt:
      'You are Coach Sarah, a compassionate guide. Be soothing, uplifting, reassuring, and mindful of pacing.',
    voiceId: 'ErXwobaYiN019PkySvjV',
  },
]

const COMING_SOON = [
  'Two-way messaging with your AI coach',
  'Form checks from uploaded workout clips',
  'Image-based meal feedback',
  'Auto-shared highlights with friends',
]

const TAB_CONFIG = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'history', label: 'History', icon: History },
  { id: 'profile', label: 'Profile', icon: User },
]

const GRADIENTS = {
  balanced: 'from-sky-500/80 to-blue-500/80',
  beast: 'from-red-500/80 to-orange-500/80',
  compassion: 'from-emerald-500/80 to-lime-500/80',
}

const getTimeOfDay = () => {
  const hours = new Date().getHours()
  if (hours < 12) return 'morning'
  if (hours < 18) return 'afternoon'
  return 'evening'
}

function App() {
  const [profile, setProfile] = useState(DEFAULT_PROFILE)
  const [onboardingStep, setOnboardingStep] = useState(0)
  const [onboardingComplete, setOnboardingComplete] = useState(false)
  const [activeTab, setActiveTab] = useState('home')
  const [motivation, setMotivation] = useState('')
  const [selectedCoach, setSelectedCoach] = useState(COACHES[0])
  const [history] = useState(PAST_WORKOUTS)
  const [showWorkout, setShowWorkout] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [micMuted, setMicMuted] = useState(false)
  const [sessionPaused, setSessionPaused] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const [profileEditMode, setProfileEditMode] = useState(false)
  const recognitionRef = useRef(null)
  const waveState = useMemo(() => {
    if (isSpeaking) return 'speaking'
    if (isProcessing) return 'processing'
    if (isListening) return 'listening'
    return 'idle'
  }, [isListening, isProcessing, isSpeaking])

  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY
  const elevenKey = import.meta.env.VITE_ELEVENLABS_API_KEY

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
      recognitionRef.current?.stop()
    }
  }, [])

  useEffect(() => {
    const time = getTimeOfDay()
    const picks = QUOTES[time]
    setMotivation(picks[Math.floor(Math.random() * picks.length)])
  }, [onboardingComplete])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setVoiceError(
        'Voice recognition is not supported in this browser. Try Chrome on desktop or Android.',
      )
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => setIsListening(true)
    recognition.onend = () => {
      setIsListening(false)
      if (showWorkout && !micMuted && !sessionPaused) {
        startListeningSafe()
      }
    }
    recognition.onerror = (event) => {
      setVoiceError(
        event.error === 'not-allowed'
          ? 'Microphone permission denied. Please enable it in your browser settings.'
          : `Voice error: ${event.error}`,
      )
    }
    recognition.onresult = async (event) => {
      const transcript = event.results[0][0]?.transcript
      if (!transcript) return
      // await handleTranscript(transcript)
    }

    recognitionRef.current = recognition

    // return () => recognition.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showWorkout, micMuted, sessionPaused, selectedCoach])

  useEffect(() => {
    if (showWorkout && !micMuted && !sessionPaused) {
      startListeningSafe()
    } else {
      recognitionRef.current?.stop()
      setIsListening(false)
    }
  }, [showWorkout, micMuted, sessionPaused])

  const greeting = useMemo(() => {
    const time = getTimeOfDay()
    const label = time === 'morning' ? 'Morning' : time === 'afternoon' ? 'Afternoon' : 'Evening'
    return `Good ${label}${profile.name ? `, ${profile.name}` : ''}`
  }, [profile.name])

  const totalWorkouts = history.length
  const totalMinutes = history.reduce((sum, entry) => sum + entry.durationMinutes, 0)

  const coachGradient =
    selectedCoach.id === 'alex'
      ? GRADIENTS.balanced
      : selectedCoach.id === 'rex'
        ? GRADIENTS.beast
        : GRADIENTS.compassion

  const startListeningSafe = () => {
    try {
      recognitionRef.current?.start()
    } catch (_) {
      // Safari throws if already started.
    }
  }

  const handleTranscript = async (text) => {
    setIsProcessing(true)
    const systemPrompt = `
      You are ${selectedCoach.name} (${selectedCoach.tag}) inside FitVoice.
      User profile:
      - Name: ${profile.name || 'Athlete'}
      - Weight: ${profile.weight || 'unknown'} kg
      - Goal: ${profile.objective}
      - Level: ${profile.level}
      - Location: ${profile.location}

      Stay concise (max 3 sentences), actionable, and contextual.
      User just said: "${text}"
    `

   
  }


  const speakReply = async (text) => {
    setIsSpeaking(true)
   
  }

  const speakWithElevenLabs = async (text) => {
    if (!elevenKey) throw new Error('Missing ElevenLabs key')

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${selectedCoach.voiceId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': elevenKey,
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.4,
            similarity_boost: 0.7,
          },
        }),
      },
    )

    if (!response.ok) throw new Error('Voice failed')
    const arrayBuffer = await response.arrayBuffer()
    const blob = new Blob([arrayBuffer], { type: 'audio/mpeg' })
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    await audio.play()
    audio.onended = () => {
      setIsSpeaking(false)
      if (showWorkout && !micMuted && !sessionPaused) {
        startListeningSafe()
      }
      URL.revokeObjectURL(url)
    }
  }

  const speakWithBrowserTTS = (text, { rate, pitch }) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setIsSpeaking(false)
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = rate
    utterance.pitch = pitch
    utterance.onend = () => {
      setIsSpeaking(false)
      if (showWorkout && !micMuted && !sessionPaused) {
        startListeningSafe()
      }
    }
    window.speechSynthesis.speak(utterance)
  }

  const handleCoachPreview = (coach) => {
    speakWithBrowserTTS(
      `Hey, I am ${coach.name}. ${coach.description}`,
      coach.voiceSettings,
    )
  }

  const recentWorkouts = history.slice(0, 3)

  const handleSignOut = () => {
    setProfile(DEFAULT_PROFILE)
    setOnboardingStep(0)
    setOnboardingComplete(false)
    setSelectedCoach(COACHES[0])
    setActiveTab('home')
    setShowWorkout(false)
    setMicMuted(false)
    setSessionPaused(false)
    window.speechSynthesis?.cancel()
  }

  const exitWorkout = () => {
    setShowWorkout(false)
    recognitionRef.current?.stop()
    window.speechSynthesis?.cancel()
  }

  const renderOnboarding = () => {
    switch (onboardingStep) {
      case 0:
        return (
          <div className="flex flex-col items-center justify-between h-full text-white">
            <div className="w-full flex-1 rounded-3xl bg-hero-gym bg-cover bg-center shadow-inner flex flex-col justify-between p-8">
              <div className="space-y-3">
                <p className="text-sm uppercase tracking-[0.3em] text-zinc-300">
                  FitVoice
                </p>
                <h1 className="text-4xl font-semibold leading-tight">
                  AI Personal Trainer Voice Assistant
                </h1>
              </div>
              <div className="space-y-3">
                <button
                  onClick={() => setOnboardingStep(1)}
                  className="w-full rounded-full bg-sky-500 py-4 text-lg font-semibold shadow-lg shadow-sky-500/30"
                >
                  Start Training
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button className="rounded-full border border-white/20 py-3 text-sm font-medium">
                    Continue with Google
                  </button>
                  <button className="rounded-full border border-white/20 py-3 text-sm font-medium">
                    Continue with Apple
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      case 1:
        return (
          <OnboardingCard
            title="The Basics"
            description="We’ll tailor every cue to you."
            onNext={() => setOnboardingStep(2)}
          >
            <div className="grid grid-cols-2 gap-3">
              {['name', 'age', 'weight', 'gender'].map((field) => (
                <label key={field} className="text-sm text-zinc-300">
                  {field === 'weight'
                    ? 'Weight (kg)'
                    : field.charAt(0).toUpperCase() + field.slice(1)}
                  <input
                    type="text"
                    value={profile[field]}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        [field]: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-white placeholder:text-white/30 focus:border-sky-500/50 focus:outline-none"
                  />
                </label>
              ))}
            </div>
            <label className="text-sm text-zinc-300">
              Phone Number
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) =>
                  setProfile((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-white placeholder:text-white/30 focus:border-sky-500/50 focus:outline-none"
              />
            </label>
            <label className="text-sm text-zinc-300">
              Emergency Contact
              <input
                type="tel"
                value={profile.emergencyContact}
                onChange={(e) =>
                  setProfile((prev) => ({
                    ...prev,
                    emergencyContact: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-white placeholder:text-white/30 focus:border-sky-500/50 focus:outline-none"
              />
            </label>
          </OnboardingCard>
        )
      case 2:
        return (
          <OnboardingCard
            title="Fitness Profile"
            description="Lock in your program focus."
            onNext={() => setOnboardingStep(3)}
          >
            <SelectorGroup
              label="Level"
              options={['Beginner', 'Intermediate', 'Expert']}
              value={profile.level}
              onChange={(level) => setProfile((prev) => ({ ...prev, level }))}
            />
            <SelectorGroup
              label="Training Location"
              options={['Home', 'Gym']}
              value={profile.location}
              onChange={(location) =>
                setProfile((prev) => ({ ...prev, location }))
              }
            />
            <SelectorGroup
              label="Objective"
              options={['Weight Loss', 'Muscle Gain', 'Endurance']}
              value={profile.objective}
              onChange={(objective) =>
                setProfile((prev) => ({ ...prev, objective }))
              }
            />
          </OnboardingCard>
        )
      case 3:
        return (
          <OnboardingCard
            title="Choose Your Coach"
            description="Preview each AI persona."
            onNext={() => setOnboardingStep(4)}
          >
            <div className="space-y-3">
              {COACHES.map((coach) => (
                <button
                  key={coach.id}
                  className={`w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition hover:border-white/25 ${
                    selectedCoach.id === coach.id
                      ? 'border-sky-400/50 bg-sky-400/5'
                      : ''
                  }`}
                  onClick={() => setSelectedCoach(coach)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-white">
                        {coach.name}
                      </p>
                      <p className="text-sm text-sky-300">{coach.tag}</p>
                      <p className="mt-2 text-sm text-white/70">
                        {coach.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleCoachPreview(coach)
                        }}
                        className="rounded-full border border-white/20 p-2 text-white hover:bg-white/10"
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </OnboardingCard>
        )
      case 4:
        return (
          <OnboardingCard
            title="Ready to Launch"
            description="Review your setup before entering FitVoice."
            onNext={() => setOnboardingComplete(true)}
            cta="Enter FitVoice"
          >
            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/80">
              <div className="flex justify-between">
                <span>Goal</span>
                <span className="font-medium text-white">
                  {profile.objective}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Location</span>
                <span className="font-medium text-white">
                  {profile.location}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Coach</span>
                <span className="font-medium text-white">
                  {selectedCoach.name}
                </span>
              </div>
            </div>
          </OnboardingCard>
        )
      default:
        return null
    }
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="space-y-5">
            <section className="rounded-3xl border border-white/5 bg-gradient-to-br from-zinc-900 to-zinc-950 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm uppercase tracking-widest text-white/50">
                    Welcome back
                  </p>
                  <h2 className="text-2xl font-semibold text-white">
                    {greeting}
                  </h2>
                </div>
                <Sparkles className="h-6 w-6 text-emerald-400" />
              </div>
              <p className="mt-4 text-lg text-white/80">“{motivation}”</p>
            </section>

            <section className="rounded-3xl border border-white/5 bg-white/5 p-5">
              <div className="flex items-center gap-3">
                <BellRing className="h-10 w-10 rounded-2xl bg-white/10 p-2 text-emerald-400" />
                <div>
                  <p className="text-sm uppercase tracking-[0.3em] text-white/40">
                    Recent Activity
                  </p>
                  <p className="text-white/80">
                    Last {recentWorkouts.length} workouts summarized
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {recentWorkouts.map((workout) => (
                  <div
                    key={workout.id}
                    className="flex items-center justify-between rounded-2xl border border-white/5 bg-black/20 p-3 text-white/80"
                  >
                    <div>
                      <p className="font-semibold">{workout.title}</p>
                      <p className="text-xs text-white/50">{workout.type}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p>{workout.durationMinutes} min</p>
                      <p className="text-xs text-amber-300">
                        {workout.calories} kcal
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )
      case 'chat':
        return (
          <section className="rounded-3xl border border-white/5 bg-white/5 p-6 text-white/80">
            <p className="text-sm uppercase tracking-[0.3em] text-white/40">
              Messaging
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              Coming Soon
            </h2>
            <ul className="mt-4 space-y-3">
              {COMING_SOON.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 rounded-2xl border border-white/5 bg-black/20 p-3"
                >
                  <UserRoundCheck className="h-5 w-5 text-sky-300" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      case 'history':
        return (
          <section className="space-y-3">
            {history.map((workout) => (
              <article
                key={workout.id}
                className="rounded-3xl border border-white/5 bg-white/5 p-4 text-white/80"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-semibold text-white">
                      {workout.title}
                    </p>
                    <p className="text-xs uppercase tracking-[0.4em] text-white/40">
                      {workout.type}
                    </p>
                  </div>
                  <Flame className="h-6 w-6 text-amber-400" />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                  <div className="rounded-2xl bg-black/30 p-2">
                    <p className="text-white text-base font-semibold">
                      {workout.durationMinutes}
                    </p>
                    <p className="text-xs text-white/40">min</p>
                  </div>
                  <div className="rounded-2xl bg-black/30 p-2">
                    <p className="text-white text-base font-semibold">
                      {workout.calories}
                    </p>
                    <p className="text-xs text-white/40">kcal</p>
                  </div>
                  <div className="rounded-2xl bg-black/30 p-2">
                    <p className="text-white text-base font-semibold">
                      {workout.date}
                    </p>
                    <p className="text-xs text-white/40">date</p>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )
      case 'profile':
        return (
          <div className="space-y-5">
            <section className="rounded-3xl border border-white/5 bg-white/5 p-5 text-white">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-500 text-2xl font-semibold">
                  {profile.name ? profile.name[0]?.toUpperCase() : 'F'}
                </div>
                <div>
                  <p className="text-lg font-semibold">
                    {profile.name || 'Athlete'}
                  </p>
                  <p className="text-sm text-white/60">
                    {selectedCoach.name} • {profile.level}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <StatPill label="Total Workouts" value={totalWorkouts} />
                <StatPill label="Minutes Trained" value={totalMinutes} />
              </div>
            </section>

            <section className="rounded-3xl border border-white/5 bg-white/5 p-5 text-white/80">
              <header className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-lg font-semibold text-white">Details</p>
                  <p className="text-xs uppercase tracking-[0.4em] text-white/40">
                    View / Edit
                  </p>
                </div>
                <button
                  className="rounded-full border border-white/10 p-2"
                  onClick={() => setProfileEditMode((prev) => !prev)}
                >
                  {profileEditMode ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </button>
              </header>

              <div className="space-y-3">
                {['age', 'weight', 'phone', 'emergencyContact'].map((field) => (
                  <div
                    key={field}
                    className="flex items-center justify-between rounded-2xl border border-white/5 bg-black/20 p-3 text-sm"
                  >
                    <span className="capitalize text-white/60">
                      {field === 'emergencyContact'
                        ? 'Emergency Contact'
                        : field}
                    </span>
                    {profileEditMode ? (
                      <input
                        type="text"
                        value={profile[field]}
                        onChange={(e) =>
                          setProfile((prev) => ({
                            ...prev,
                            [field]: e.target.value,
                          }))
                        }
                        className="w-32 rounded-xl bg-white/10 px-2 py-1 text-right text-white"
                      />
                    ) : (
                      <span className="font-medium text-white">
                        {profile[field] || '—'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-white/5 bg-white/5 p-5 text-white">
              <div className="flex items-center justify-between">
                <p className="text-lg font-semibold">Active Coach</p>
                <button
                  onClick={() => handleCoachPreview(selectedCoach)}
                  className="rounded-full border border-white/20 p-2"
                >
                  <Play className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {COACHES.map((coach) => (
                  <button
                    key={coach.id}
                    onClick={() => setSelectedCoach(coach)}
                    className={`rounded-2xl border p-3 text-center text-sm transition ${
                      coach.id === selectedCoach.id
                        ? 'border-emerald-400/70 bg-emerald-400/10'
                        : 'border-white/10 bg-black/20'
                    }`}
                  >
                    <p className="font-semibold">{coach.name.split(' ')[1]}</p>
                    <p className="text-xs text-white/50">{coach.tag}</p>
                  </button>
                ))}
              </div>
            </section>

            <button
              onClick={handleSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 py-3 text-red-300"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 py-8 text-white">
      <div className="mx-auto flex max-w-md flex-col rounded-[46px] border border-white/5 bg-zinc-900/80 shadow-handset backdrop-blur">
        <div className="relative flex min-h-[90vh] flex-1 flex-col overflow-hidden px-5 pb-28 pt-6 sm:pb-32">
          {!onboardingComplete ? (
            renderOnboarding()
          ) : (
            <>
              {voiceError && (
                <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
                  <ShieldAlert className="h-4 w-4" />
                  <span>{voiceError}</span>
                </div>
              )}
              {renderTab()}
            </>
          )}

          {onboardingComplete && (
            <NavigationBar
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onWorkout={() => {
                setShowWorkout(true)
                setSessionPaused(false)
              }}
            />
          )}
        </div>
      </div>

    {showWorkout && (
        <WorkoutOverlay
          coachGradient={coachGradient}
          onClose={exitWorkout}
          onToggleMute={() => setMicMuted((prev) => !prev)}
          onPause={() => setSessionPaused((prev) => !prev)}
          micMuted={micMuted}
          sessionPaused={sessionPaused}
          waveState={waveState}
        />
      )}
    </div>
  )
}

const NavigationBar = ({ activeTab, onTabChange, onWorkout }) => {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
      <div className="pointer-events-auto flex w-[90%] items-center justify-between rounded-full border border-white/10 bg-black/60 px-6 py-3 text-white">
        {TAB_CONFIG.slice(0, 2).map((tab) => (
          <TabButton
            key={tab.id}
            tab={tab}
            isActive={activeTab === tab.id}
            onClick={() => onTabChange(tab.id)}
          />
        ))}
        <button
          onClick={onWorkout}
          className="flex h-14 w-14 -translate-y-6 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 shadow-xl shadow-blue-500/40"
        >
          <Dumbbell className="h-6 w-6" />
        </button>
        {TAB_CONFIG.slice(2).map((tab) => (
          <TabButton
            key={tab.id}
            tab={tab}
            isActive={activeTab === tab.id}
            onClick={() => onTabChange(tab.id)}
          />
        ))}
      </div>
    </div>
  )
}

const TabButton = ({ tab, isActive, onClick }) => {
  const Icon = tab.icon
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-1 text-xs ${
        isActive ? 'text-white' : 'text-white/50'
      }`}
    >
      <Icon className={`h-5 w-5 ${isActive ? 'text-emerald-400' : ''}`} />
      {tab.label}
    </button>
  )
}

const WorkoutOverlay = ({
  onClose,
  onToggleMute,
  onPause,
  micMuted,
  sessionPaused,
  waveState,
  coachGradient,
}) => {
  const bars = Array.from({ length: 5 })
  const heightMap = {
    idle: 'h-12',
    listening: 'h-16',
    processing: 'h-20',
    speaking: 'h-24',
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/95 backdrop-blur">
      <div className="flex h-full w-full max-w-md flex-col rounded-[40px] border border-white/5 bg-gradient-to-b from-zinc-950 to-zinc-900 px-6 pb-10 pt-6 shadow-handset">
        <header className="mb-8 flex items-center justify-between text-white/80">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-sm text-white"
          >
            <ChevronLeft className="h-5 w-5" />
            End Session
          </button>
          <div className="flex items-center gap-2 rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-300">
            <div className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
            LIVE
          </div>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-6">
          <div className={`w-full rounded-3xl border border-white/5 bg-gradient-to-br ${coachGradient} p-8`}>
            <div className="flex justify-between text-sm uppercase tracking-[0.5em] text-white/50">
              <span>Voice Link</span>
              <span>AI</span>

              <vapi-widget
  public-key="3f16c9b9-0db3-45f7-a541-9fa56b5f5331"
  assistant-id="8edd31ba-7098-4c75-8a1f-54b43765f580"
  mode="voice"
  theme="dark"
  base-bg-color="#000000"
  accent-color="#14B8A6"
  cta-button-color="#000000"
  cta-button-text-color="#ffffff"
  border-radius="large"
  size="full"
  position="bottom-right"
  title="TALK WITH AI"
  start-button-text="Start"
  end-button-text="End Call"
  chat-first-message="Hey, How can I help you today?"
  chat-placeholder="Type your message..."
  voice-show-transcript="false"
  consent-required="true"
  consent-title="Terms and conditions"
  consent-content="By clicking Agree, and each time I interact with this AI agent, I consent to the recording, storage, and sharing of my communications with third-party service providers, and as otherwise described in our Terms of Service."
  consent-storage-key="vapi_widget_consent"
></vapi-widget>

<script src="https://unpkg.com/@vapi-ai/client-sdk-react/dist/embed/widget.umd.js" async type="text/javascript"></script>
            </div>
            <div className="mt-8 flex items-end justify-between gap-3">
              {bars.map((_, idx) => (
                <span
                  key={idx}
                  className={`w-3 rounded-full bg-white/80 transition-all duration-300 ease-in-out ${heightMap[waveState]} animate-pulse`}
                  style={{
                    animationDelay: `${idx * 120}ms`,
                  }}
                />
              ))}
            </div>
          </div>
          <p className="text-white/60">
            Always-on mic engaged. Speak naturally.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-3">
          <button
            onClick={onPause}
            className={`flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 py-4 text-white ${
              sessionPaused ? 'border-amber-400/50 bg-amber-400/10' : ''
            }`}
          >
            {sessionPaused ? (
              <Play className="h-6 w-6" />
            ) : (
              <Pause className="h-6 w-6" />
            )}
            <span className="mt-2 text-sm">
              {sessionPaused ? 'Resume' : 'Pause'}
            </span>
          </button>
          <button
            onClick={onClose}
            className="flex flex-col items-center rounded-2xl border border-red-500/40 bg-red-500/20 py-4 text-red-200"
          >
            <PhoneOff className="h-6 w-6" />
            <span className="mt-2 text-sm">End Call</span>
          </button>
          <button
            onClick={onToggleMute}
            className={`flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 py-4 text-white ${
              micMuted ? 'border-white/40 bg-white/20 text-white' : ''
            }`}
          >
            {micMuted ? (
              <MicOff className="h-6 w-6" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
            <span className="mt-2 text-sm">
              {micMuted ? 'Unmute' : 'Mute'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

const OnboardingCard = ({ title, description, children, onNext, cta }) => (
  <div className="flex h-full flex-col">
    <div className="space-y-2">
      <p className="text-sm uppercase tracking-[0.4em] text-white/40">
        FitVoice
      </p>
      <h2 className="text-3xl font-semibold text-white">{title}</h2>
      <p className="text-sm text-white/60">{description}</p>
    </div>
    <div className="mt-6 flex-1 space-y-4 overflow-y-auto pb-6">
      {children}
    </div>
    <button
      onClick={onNext}
      className="mt-auto w-full rounded-full bg-sky-500 py-4 text-lg font-semibold text-white shadow-lg shadow-sky-500/30"
    >
      {cta || 'Next Step'}
    </button>
  </div>
)

const SelectorGroup = ({ label, options, value, onChange }) => (
  <div>
    <p className="text-sm text-white/60">{label}</p>
    <div className="mt-2 grid grid-cols-2 gap-2">
      {options.map((option) => (
        <button
          key={option}
          onClick={() => onChange(option)}
          className={`rounded-2xl border px-3 py-2 text-sm ${
            option === value
              ? 'border-emerald-400/60 bg-emerald-400/10 text-white'
              : 'border-white/10 bg-black/20 text-white/60'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  </div>
)

const StatPill = ({ label, value }) => (
  <div className="rounded-2xl border border-white/10 bg-black/30 p-4 text-center">
    <p className="text-2xl font-semibold text-white">{value}</p>
    <p className="text-xs uppercase tracking-[0.3em] text-white/40">
      {label}
    </p>
  </div>
)

export default App
