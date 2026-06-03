AI Foreign Teacher — Adaptive Digital Avatar
Module Placement
Add "AI Foreign Teacher" as the seventh sidebar item, below "Geometry Lab". Icon: abstract sound-wave face (three vertical wave bars forming a minimalist profile), 2.5px stroke, rounded caps. Active state: 3px Focus Amber (#FFB800) left border + #E8F4FD background fill.
Design Philosophy
This is not a cartoon tutor. It is a holographic language companion—an AI entity that learns the user's weaknesses from lecture data and adapts every conversation. The visual tone must feel like a "personal language coach projected from the U盘," not a generic chatbot.
Page Layout: The Holographic Studio
Three-zone composition. No traditional chat bubbles floating over a blank page.
Center 50% — The Avatar Pod
Background: #0A2540 (Deep Space Blue). This is the only page in the app that uses the dark theme as the primary canvas—creating theatrical focus on the avatar.
A large circular "projection base" at the bottom center: 240px diameter, 1px stroke #00C9A7 at 30% opacity, with a faint radial glow rgba(0, 201, 167, 0.15) rising upward.
The avatar itself floats above this base.
Right 35% — Conversation & Context Panel
Background: #FFFFFF.
Left border: 1px #E8ECF0.
Contains: live transcript, adaptive learning notifications, and session goals.
Bottom 15% — Voice Command Bar
A floating pill-shaped bar centered at the bottom of the Avatar Pod.
Background: rgba(255, 255, 255, 0.1) + backdrop blur 12px. Border: 1px rgba(255, 255, 255, 0.2).
This is the primary input mechanism—voice-first, text-second.
The Digital Avatar Visual System (Critical)
Do not use a realistic human face (uncanny valley). Do not use a 3D cartoon character (cheapens the tech).
Avatar Form: An abstract geometric face constructed from:
A soft hexagonal head outline (2px stroke, #FFFFFF at 60% opacity).
Eyes: Two small Mint (#00C9A7) dots that blink slowly (3s interval).
Mouth: A horizontal waveform line that animates in sync with speech—flat when silent, oscillating when speaking.
Shoulders/collar: Suggested by two simple curved lines, not detailed anatomy.
Holographic Effects:
Scan lines: A very subtle horizontal line pattern overlay (1px lines, #FFFFFF at 3% opacity, 8px apart) moving upward slowly. This makes it feel like a projected hologram.
Glitch micro-moments: When the AI "thinks" or processes behavior data, the avatar briefly flickers (simulate with a 0.1s opacity shift to 80% and a 2px horizontal offset, then snap back).
Ambient particles: Tiny #00C9A7 and #FFB800 dots (2px) floating upward from the base, fading out. 8–12 particles max. Never distract from the face.
State Visual Language:
Idle/Listening: Waveform mouth flat. Eyes gently pulsing. Base glow steady.
Speaking: Mouth waveform active (amplitude varies). A soft #00C9A7 glow intensifies around the head (outer shadow 0px 0px 40px rgba(0,201,167,0.2)).
Thinking/Adapting: Avatar tilts 2 degrees (simulate with frame rotation). Eyes narrow to slits. A Focus Amber ring spins around the head (1px stroke, 120px diameter, 2s rotation loop) to signal "processing your learning data."
Error/No Input: Eyes turn to #FF6B6B (Coral) for 1.5s, then fade back. No harsh red backgrounds.
Voice Command Bar (Bottom Center)
Default State: A 56px-high pill. Centered icon: microphone, #FFFFFF at 70%. Text: "Hold to speak" in 14px, #FFFFFF at 50%.
Recording State: Pill expands to 320px width. A live audio waveform appears inside (Mint and Amber gradient bars, centered). Text changes to "Listening..." in #FFFFFF.
Processing State: Waveform becomes a single smooth sine wave oscillating. Text: "Adapting to your profile..." in #FFB800.
Text Input Toggle: A small keyboard icon (20px) at the right end of the pill, for quiet environments.
Right Panel: Conversation & Adaptive Insights
Header Section:
Session title: "Conversation · Advanced Data Structures" (or whatever course triggered this).
Below: A context chip showing why this topic was chosen: "Based on your weak point: Time Complexity Analysis" — Mint pill background, #0A2540 text.
Live Transcript:
User speech: Right-aligned, #0A2540 text on #F6F9FC background, 12px radius.
AI speech: Left-aligned, #FFFFFF text on #E8F4FD background, 12px radius. Preceded by a tiny Mint dot (6px) to indicate the avatar spoke.
Timestamp: 11px, #415A77, aligned to the outer edge of each bubble.
Adaptive Learning Notification (The "Self-Optimization" Moment):
When the AI adjusts difficulty based on behavior data, a special card slides in from the top of the panel.
Background: #FFFFFF with a 2px left border in #FFB800.
Icon: A small spark/star in #FFB800.
Text: "AI adjusted difficulty: You mastered 3/5 concepts. Next topic unlocked." 14px/20px, #0A2540.
This is the visual proof of "autonomous optimization."
Session Goals:
A collapsible section at the bottom.
Progress rings (24px) for: Fluency, Accuracy, Confidence. Colors: Mint for on-track, Amber for in-progress, Coral for needs work.
Cross-Module Integration (Prototype Links)
This is what makes it a system, not an isolated feature:
From Weak Points: A "Practice with AI Teacher" button on any weak point card. Clicking it opens this module with the avatar already primed on that topic (pre-load the context chip).
From Memory Archive: On the timeline, any English/foreign language lecture has a "Replay as Conversation" node. Clicking it launches the avatar with that lecture's transcript as the script.
From Dashboard: If the recorded lecture is detected as a language class, the "AI Tutor Ready" card becomes "AI Foreign Teacher Ready" with a wave icon instead of a chat icon.
Color Lock for Dark Canvas
Because this is the only dark-themed page:
Avatar canvas: #0A2540 only. Never pure black.
Avatar lines: #FFFFFF at 60–80% opacity. Never 100% (too harsh in dark mode).
Accent glows: #00C9A7 (Mint) for AI presence, #FFB800 (Amber) for data-processing moments, #FF6B6B (Coral) only for the eyes' error state.
Panel background: #FFFFFF (the contrast between dark canvas and white panel creates a "control room" feeling).
Micro-Interactions for Demo Video
Entrance: The Avatar Pod fades up from 0% brightness over 800ms. The base ring draws itself (stroke-dashoffset animation, 1s). The avatar materializes from 20% opacity to 80% with a 0.3s glitch flicker.
User Speaks: The waveform in the bottom pill reacts in real-time. When the user stops, the pill contracts and the avatar's mouth begins animating as the AI responds.
Adaptive Moment: Mid-conversation, the spinning Amber ring appears around the avatar's head for 2s. The right panel slides down the "AI adjusted difficulty" notification. This is the "wow" moment—proof that the U盘 is learning.
Topic Transition: When the user masters a concept, the avatar's eyes brighten to full Mint, and a subtle shockwave ring expands from the base (scale 1 → 2, opacity 50% → 0%, 600ms).
Deliverable Checklist
[ ] AI Foreign Teacher sidebar item with wave-face icon
[ ] Avatar Pod frame (dark canvas, projection base, geometric avatar in 4 states)
[ ] Voice Command Bar (default/recording/processing states)
[ ] Right Panel (transcript + adaptive notification + session goals)
[ ] Prototype flow: Weak Point → "Practice with AI Teacher" → Avatar pre-loaded with context
[ ] Prototype flow: User speaks → AI thinks (spinning ring) → AI responds (mouth waveform)