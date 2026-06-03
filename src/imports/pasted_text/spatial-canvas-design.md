Module Placement
Add "Geometry Lab" as the sixth sidebar item, below "Memory Archive". Icon: isometric wireframe cube, 2.5px stroke, rounded corners. Active state: 3px Focus Amber (#FFB800) left border + #E8F4FD subtle background fill.
Page Layout: The Spatial Canvas
Split-screen composition. No floating modals—everything is anchored.
Left 70% — The Canvas
Background: #F0F4F8 (not pure white; reduces eye strain for spatial thinking).
Perspective grid: 1px lines in #D1D9E0, fading to 0% opacity at the edges. Converging to a single vanishing point at center-bottom. This creates instant depth without clutter.
Ambient glow: A very faint radial gradient (#0A2540 at 3% opacity) from the center outward. The canvas should feel like a "holographic workbench."
Right 30% — AI Insight Panel
Width: 380px. White surface (#FFFFFF). Left border: 1px #E8ECF0.
This panel is always visible but shows a "Select a geometry node" idle state until the user clicks a hotspot.
Bottom 80px — Component Dock
White background, 1px top border #E8ECF0.
Horizontal scroll of draggable geometry primitives: Cube, Sphere, Cylinder, Cone, Pyramid, Prism. All rendered as 2.5D isometric line art (not flat icons).
The 3D Model Visual System (Figma-Executable)
Do not attempt real-time 3D rendering. Use 2.5D Isometric Illustration with Smart Animate state transitions.
Model Structure:
Edges: #0A2540 (Deep Space Blue), 2px stroke, round joins.
Faces: Fill #FFFFFF at 40% opacity + Background Blur 8px. This is critical—glassmorphism makes it feel like a projected hologram.
Hidden/Back edges: #415A77 (Slate Blue), 1px, dashed line (4px dash, 4px gap).
Selected face/edge: Stroke #00C9A7 (Mint) at 2.5px + outer glow rgba(0, 201, 167, 0.30), 6px blur. It should look like a laser scan highlight.
Rotation States (Smart Animate):
Pre-build 3 isometric angles for each model (e.g., 30°, 60°, 90° rotation).
Transition between them with 400ms Smart Animate, ease-in-out. This simulates "free rotation" perfectly for a prototype demo.
AI Annotation Hotspots (The "Magic Moment")
These are the primary interactive elements. They must feel like intelligent sensors, not static buttons.
Default State:
10px circle. Fill #FFB800 (Focus Amber).
Pulse ring: A 24px concentric ring, 1.5px stroke, #FFB800 at 20% opacity. Animate scale 1.0 → 1.4 → 1.0 over 2s loop. This signals "AI has detected a knowledge point."
Label: 11px uppercase text, #415A77, tracking 0.5px, positioned 12px to the right of the dot (e.g., "VERTEX A", "EDGE AB", "DIHEDRAL ANGLE").
Hover State:
Dot scales to 14px.
Tooltip appears: White card, 8px radius, soft shadow (0 4px 12px rgba(10,37,64,0.08)). Contains the geometry term in #0A2540 and a 1-line AI summary in #415A77.
Active/Clicked State:
Dot becomes a dual-ring: inner #00C9A7 (Mint) 8px, outer #FFB800 14px with 2px gap.
A thin Mint line (1px, rgba(0,201,167,0.5)) draws itself from the hotspot to the right panel, visually connecting the model to the explanation.
AI Insight Panel Content (Right Side)
When a hotspot is clicked, the panel transitions from idle to active:
Header Section:
Geometry term in 20px/600 #0A2540.
Below it: a tag indicating source. If from today's lecture: "From Lecture · 00:34:12" in a Mint pill (#E6FAF5 background, #00C9A7 text). If it's a weak point: "Needs Review" in a Coral pill (#FFEAEA background, #FF6B6B text).
Knowledge Card:
Definition: 15px/24px body text. Key terms inline-highlighted with left-border accent (3px Mint line + #F6F9FC background), NOT bright yellow background. This preserves reading focus.
AI Solution Path: A vertical stepper. 4 steps max.
Step circles: 24px, Mint fill, white number.
Connector line: 1px #E8ECF0.
Step text: 14px/20px.
Spatial Hint: A small 2D schematic diagram (isometric or flat) illustrating the specific angle/relationship. Keep it minimal—just enough to bridge the gap between 3D intuition and 2D textbook logic.
Action Bar: Two buttons at the bottom.
"Add to Weak Points" (ghost button, #415A77 text, 1px border).
"Practice Problem" (solid button, #0A2540 fill, white text).
Idle State (when nothing is selected):
Centered illustration: A faint wireframe cube at 10% opacity.
Text: "Click any highlighted node on the model to reveal AI analysis." 15px, #415A77.
Bottom Component Dock
Primitives: Cube, Sphere, Cylinder, Cone, Pyramid, Tetrahedron.
Visual Style: Each is a 48px isometric wireframe icon. Default: #415A77 stroke. Hover: #0A2540 stroke + #F6F9FC background pill. Dragging state: 80% opacity, drop shadow follows cursor.
Add Button: A "+" circle at the far right, #0A2540 fill, white icon. Used to "import from course" (AI auto-generates the model from lecture content).
Color Lock (Do Not Deviate)
To maintain the "learning focus" science:
Canvas background: Never use pure white. Always #F0F4F8.
Hotspots: Only #FFB800. Never red. Never green. Yellow triggers attention without anxiety.
Selected geometry: Only #00C9A7. This color is associated with "comprehension" and cognitive ease.
Weak point warnings: Only #FF6B6B, and only as text tags or icons, never as large backgrounds.
Critical Micro-Interactions for the Demo Video
Entrance: When the user navigates to Geometry Lab, the canvas fades in from 0% to 100% over 600ms. The model "assembles" itself—edges draw in sequentially (simulate with 3 overlapping frames and Smart Animate). Hotspots appear last, with 0.2s stagger.
Rotation: When the user clicks the "Rotate" toolbar button, the model snaps to the next pre-built isometric angle with a smooth 400ms transition.
Connection Line: When a hotspot is clicked, the Mint line connecting the model to the right panel should "draw" itself (use a line with 0% width → 100% width, masked by a container, 300ms).
Toolbar: Float a 48px-high pill-shaped toolbar at the top-center of the canvas. Background: rgba(255,255,255,0.8) + backdrop blur. Icons: Rotate, Move, Reset View, Toggle AI Labels, Toggle Hidden Edges. Icons in #415A77, active icon in #0A2540 with Mint dot indicator below it.
Deliverable Checklist
[ ] Geometry Lab sidebar item with isometric cube icon
[ ] Canvas frame with perspective grid and holographic ambient glow
[ ] One primary model (e.g., "Triangular Pyramid") in 3 rotation states
[ ] 4–6 AI hotspots with Default/Hover/Active states
[ ] AI Insight Panel with Idle and Active states
[ ] Bottom Component Dock with 6 primitives
[ ] Top floating toolbar
[ ] Prototype flow: Click hotspot → Panel slides in → Click "Practice Problem" → Quiz card overlays canvas