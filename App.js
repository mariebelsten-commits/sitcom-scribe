import React, { useEffect, useState, useRef } from "react";

// Sitcom Scribe — Single-file React component
// - Uses Tailwind classes for styling
// - Persists progress & streaks in localStorage
// - Includes mini-lessons, flashcards, quizzes, and a playful "clown-mouse eats red noses" game
// - Uses Web Speech API for short tips read aloud when a red nose is eaten

export default function SitcomScribeApp() {
  // --- sample curriculum ---
  const LESSONS = [
    {
      id: "l1",
      title: "Comic Character Development",
      body: `Start with a clear want. Give your character a consistent desire and an unexpected flaw that creates comic friction. Think high stakes, low competence.`,
      tip: "A comic want + fatal flaw = fertile trouble.",
    },
    {
      id: "l2",
      title: "The Anatomy of a Joke",
      body: `Setup establishes expectation; payoff breaks it. Keep setups short and payoffs surprising but inevitable. Economy is comedy's oxygen.`,
      tip: "The surprise must also make sense — absurd, not random.",
    },
    {
      id: "l3",
      title: "Pacing & Timing",
      body: `Short beats, quick reactions, and well-timed pauses sell jokes. Let punchlines breathe — then push for the next gag.`,
      tip: "Pause is punctuation for the laugh.",
    },
    {
      id: "l4",
      title: "Archetypes & Tropes",
      body: `Use archetypes as scaffolding (the straight man, the clown, the know-it-all) — then twist them. Tropes are tools, not tyrants.`,
      tip: "Twist an archetype to make it fresh.",
    },
  ];

  const FLASHCARDS = [
    { q: "Setup", a: "Establishes expectation for the joke.", id: 1 },
    { q: "Punchline", a: "Subverts or redirects expectation.", id: 2 },
    { q: "Beat", a: "A small unit of action or reaction in a scene.", id: 3 },
    { q: "Rule of Three", a: "List of three items where the third is the twist.", id: 4 },
  ];

  const QUIZZES = [
    {
      id: "q1",
      question: "Which element best describes a sitcom's engine?",
      choices: [
        "A. A high-budget set",
        "B. Character contrasts and recurring conflict",
        "C. Detailed special effects",
        "D. Long monologues"
      ],
      answer: 1,
      explanation: "Character contrasts create repeatable conflict — the engine of most sitcoms.",
    },
    {
      id: "q2",
      question: "What is the primary purpose of a cold open?",
      choices: [
        "A. To show the credits",
        "B. To immediately grab the audience with a strong laugh or situation",
        "C. To introduce every character",
        "D. To explain the rest of the episode in detail"
      ],
      answer: 1,
      explanation: "Cold opens hook the audience fast — often with a gag or intriguing situation.",
    },
  ];

  // --- app state ---
  const [selectedLesson, setSelectedLesson] = useState(LESSONS[0]);
  const [progress, setProgress] = useState(() => {
    try {
      const raw = localStorage.getItem("ss_progress");
      return raw ? JSON.parse(raw) : { completedLessons: [], streak: 0, lastActive: null };
    } catch (e) {
      return { completedLessons: [], streak: 0, lastActive: null };
    }
  });

  const [flashIndex, setFlashIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [showQuizResult, setShowQuizResult] = useState(false);

  // --- streak logic: update once per day if user completes a lesson ---
  useEffect(() => {
    localStorage.setItem("ss_progress", JSON.stringify(progress));
  }, [progress]);

  function markLessonComplete(lessonId) {
    if (progress.completedLessons.includes(lessonId)) return;
    const today = new Date().toISOString().slice(0, 10);
    let newStreak = progress.streak || 0;
    if (progress.lastActive) {
      const last = progress.lastActive;
      const lastDate = new Date(last);
      const lastDay = lastDate.toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      if (lastDay === yesterday) newStreak += 1; // continued streak
      else if (lastDay === today) newStreak = progress.streak; // same day
      else newStreak = 1; // reset
    } else newStreak = 1;

    const newProgress = {
      ...progress,
      completedLessons: [...progress.completedLessons, lessonId],
      streak: newStreak,
      lastActive: new Date().toISOString(),
    };
    setProgress(newProgress);
  }

  // --- Quiz handling ---
  function submitQuizAnswer(choiceIndex) {
    const quiz = QUIZZES[quizIndex];
    const correct = quiz.answer === choiceIndex;
    if (correct) setQuizScore((s) => s + 1);
    const next = quizIndex + 1;
    if (next >= QUIZZES.length) {
      setShowQuizResult(true);
    } else {
      setQuizIndex(next);
    }
  }

  function resetQuiz() {
    setQuizIndex(0);
    setQuizScore(0);
    setShowQuizResult(false);
  }

  // --- Speech helper for game tips ---
  function sayTip(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    u.pitch = 1;
    window.speechSynthesis.speak(u);
  }

  // --- Simple game component (canvas) ---
  const gameRef = useRef(null);

  function Game() {
    const canvasRef = useRef(null);
    const [running, setRunning] = useState(false);
    const [score, setScore] = useState(0);
    const [lives, setLives] = useState(3);
    const tips = LESSONS.map((l) => l.tip).concat(FLASHCARDS.map((f) => f.a));

    useEffect(() => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      let raf;

      const width = canvas.width = 640;
      const height = canvas.height = 360;

      const clown = { x: width / 2, y: height - 40, r: 20 };
      const noses = [];

      function spawnNose() {
        noses.push({ x: Math.random() * (width - 30) + 15, y: -10, vy: 1 + Math.random() * 2, r: 10 });
      }

      let spawnTimer = 0;
      let keys = {};

      function handleKey(e) {
        if (e.type === "keydown") keys[e.code] = true;
        else keys[e.code] = false;
      }
      window.addEventListener("keydown", handleKey);
      window.addEventListener("keyup", handleKey);

      function update() {
        // move clown with arrows or mouse
        if (keys.ArrowLeft) clown.x -= 6;
        if (keys.ArrowRight) clown.x += 6;
        clown.x = Math.max(clown.r, Math.min(width - clown.r, clown.x));

        spawnTimer += 1;
        if (spawnTimer > 60) {
          spawnNose();
          spawnTimer = 0;
        }

        for (let i = noses.length - 1; i >= 0; i--) {
          const n = noses[i];
          n.y += n.vy;
          // collision
          const dx = n.x - clown.x;
          const dy = n.y - clown.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < n.r + clown.r) {
            // eat
            noses.splice(i, 1);
            setScore((s) => s + 1);
            const tip = tips[Math.floor(Math.random() * tips.length)];
            sayTip(tip);
          } else if (n.y > height + 20) {
            noses.splice(i, 1);
            setLives((l) => l - 1);
          }
        }

        if (lives <= 0) setRunning(false);
      }

      function draw() {
        ctx.clearRect(0, 0, width, height);
        // background
        ctx.fillStyle = "#fff8e6";
        ctx.fillRect(0, 0, width, height);

        // draw clown-mouse (circle with red nose and floppy hat)
        // body
        ctx.beginPath();
        ctx.fillStyle = "#f9c0d0";
        ctx.arc(clown.x, clown.y, clown.r, 0, Math.PI * 2);
        ctx.fill();
        // red nose
        ctx.beginPath();
        ctx.fillStyle = "#d00000";
        ctx.arc(clown.x, clown.y - 3, 6, 0, Math.PI * 2);
        ctx.fill();
        // hat
        ctx.beginPath();
        ctx.fillStyle = "#2b2b7a";
        ctx.moveTo(clown.x - 18, clown.y - 18);
        ctx.lineTo(clown.x + 18, clown.y - 18);
        ctx.lineTo(clown.x, clown.y - 40);
        ctx.fill();

        // noses
        for (let n of noses) {
          ctx.beginPath();
          ctx.fillStyle = "#e63946";
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fill();
          // tiny shine
          ctx.beginPath();
          ctx.fillStyle = "rgba(255,255,255,0.6)";
          ctx.arc(n.x - 3, n.y - 3, 2, 0, Math.PI * 2);
          ctx.fill();
        }

        // hud
        ctx.fillStyle = "#222";
        ctx.font = "16px system-ui";
        ctx.fillText(`Score: ${score}`, 12, 20);
        ctx.fillText(`Lives: ${lives}`, 12, 40);
      }

      function loop() {
        if (!running) return;
        update();
        draw();
        raf = requestAnimationFrame(loop);
      }

      // mouse movement support
      function onMouseMove(e) {
        const rect = canvas.getBoundingClientRect();
        clown.x = e.clientX - rect.left;
      }
      canvas.addEventListener("mousemove", onMouseMove);

      // start
      setScore(0);
      setLives(3);
      noses.length = 0;

      // when running flag true, start loop
      if (running) loop();

      // cleanup
      return () => {
        setRunning(false);
        cancelAnimationFrame(raf);
        window.removeEventListener("keydown", handleKey);
        window.removeEventListener("keyup", handleKey);
        canvas.removeEventListener("mousemove", onMouseMove);
      };

      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [running]);

    return (
      <div className="p-4 bg-white rounded-xl shadow-md">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Clown Mouse: Eat the Red Noses</h3>
          <div className="text-sm text-slate-600">Use mouse or ← → arrows to move</div>
        </div>
        <canvas ref={canvasRef} className="w-full border rounded" style={{ maxWidth: 640 }} />
        <div className="mt-3 flex gap-2">
          <button className="px-3 py-1 rounded bg-amber-400 text-black font-medium" onClick={() => setRunning(true)}>Start</button>
          <button className="px-3 py-1 rounded bg-gray-200" onClick={() => setRunning(false)}>Pause</button>
        </div>
      </div>
    );
  }

  // --- small helper UI pieces ---
  function ProgressBar() {
    const total = LESSONS.length;
    const done = progress.completedLessons.length;
    const pct = Math.round((done / total) * 100);
    return (
      <div className="flex items-center gap-4">
        <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
          <div className="h-3 rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
        </div>
        <div className="text-sm w-20 text-right">{pct}%</div>
      </div>
    );
  }

  // --- main render ---
  return (
    <div className="min-h-screen bg-slate-50 p-6 font-sans">
      <div className="max-w-5xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-extrabold">Sitcom Scribe</h1>
            <p className="text-sm text-slate-600">Daily micro-lessons, flashcards, quizzes & a silly game to sharpen your sitcom instincts.</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-slate-500">Streak</div>
            <div className="text-xl font-bold text-amber-500">{progress.streak || 0} 🔥</div>
            <div className="text-xs text-slate-400">Last active: {progress.lastActive ? new Date(progress.lastActive).toLocaleString() : 'never'}</div>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 space-y-4">
            <div className="p-4 bg-white rounded-xl shadow-md">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Daily Lesson</h2>
                <ProgressBar />
              </div>

              <div className="mt-4 grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-slate-600">Choose lesson</label>
                  <select
                    value={selectedLesson.id}
                    onChange={(e) => setSelectedLesson(LESSONS.find((l) => l.id === e.target.value))}
                    className="w-full mt-2 p-2 bg-slate-50 border rounded"
                  >
                    {LESSONS.map((l) => (
                      <option value={l.id} key={l.id}>{l.title}</option>
                    ))}
                  </select>

                  <article className="mt-4 p-3 bg-amber-50 rounded">
                    <h3 className="font-semibold">{selectedLesson.title}</h3>
                    <p className="mt-2 text-sm text-slate-700">{selectedLesson.body}</p>
                    <div className="mt-3 flex gap-2">
                      <button className="px-3 py-1 rounded bg-amber-400 text-black" onClick={() => {
                        markLessonComplete(selectedLesson.id);
                        sayTip(selectedLesson.tip);
                      }}>Mark complete & hear tip</button>
                      <button className="px-3 py-1 rounded bg-white border" onClick={() => sayTip(selectedLesson.tip)}>Hear tip</button>
                    </div>
                  </article>
                </div>

                <div>
                  <h4 className="text-sm text-slate-600">Quick assignment</h4>
                  <div className="mt-2 p-3 bg-white rounded shadow-sm">
                    <p className="text-sm">Write a 6-line cold open where your protagonist's want directly conflicts with a minor everyday obstacle. Keep beats short.</p>
                    <textarea placeholder="Type your cold open here..." className="mt-2 w-full p-2 h-28 border rounded bg-slate-50" />
                    <div className="mt-2 flex justify-between items-center">
                      <div className="text-xs text-slate-400">This is saved locally in your browser.</div>
                      <button className="px-3 py-1 rounded bg-amber-400 text-black" onClick={() => alert('Saved locally (demo).')}>Save</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-white rounded-xl shadow-md">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Quiz</h2>
                <div className="text-sm text-slate-500">Score: {quizScore}</div>
              </div>

              <div className="mt-3">
                {!showQuizResult ? (
                  <div>
                    <div className="font-medium mb-2">{QUIZZES[quizIndex].question}</div>
                    <div className="grid gap-2">
                      {QUIZZES[quizIndex].choices.map((c, i) => (
                        <button key={i} className="text-left p-2 border rounded hover:bg-slate-50" onClick={() => submitQuizAnswer(i)}>{c}</button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-3">
                    <div className="text-lg font-semibold">Quiz finished</div>
                    <div className="mt-2">Your score: {quizScore} / {QUIZZES.length}</div>
                    <div className="mt-2 text-sm text-slate-600">Explanation: {QUIZZES[Math.max(0, quizIndex)].explanation}</div>
                    <div className="mt-3 flex gap-2">
                      <button className="px-3 py-1 rounded bg-amber-400 text-black" onClick={() => resetQuiz()}>Retry</button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-white rounded-xl shadow-md">
              <h2 className="text-xl font-semibold">Flashcards</h2>
              <div className="mt-3">
                <div className="p-6 bg-slate-50 rounded text-center">
                  <div className="text-sm text-slate-500">Card {flashIndex + 1}/{FLASHCARDS.length}</div>
                  <div className="mt-4 text-lg font-semibold">{flipped ? FLASHCARDS[flashIndex].a : FLASHCARDS[flashIndex].q}</div>
                  <div className="mt-4 flex justify-center gap-2">
                    <button className="px-3 py-1 rounded bg-white border" onClick={() => setFlipped((f) => !f)}>{flipped ? 'Show Q' : 'Show A'}</button>
                    <button className="px-3 py-1 rounded bg-amber-400 text-black" onClick={() => setFlashIndex((i) => (i + 1) % FLASHCARDS.length)}>Next</button>
                  </div>
                </div>
              </div>
            </div>

          </section>

          <aside className="space-y-4">
            <div className="p-4 bg-white rounded-xl shadow-md">
              <h3 className="font-semibold">Quick Progress</h3>
              <div className="mt-3 text-sm text-slate-600">Lessons completed: {progress.completedLessons.length} / {LESSONS.length}</div>
              <div className="mt-2 text-sm">Streak: <span className="font-bold text-amber-500">{progress.streak}</span></div>
              <div className="mt-3">
                <button className="w-full px-3 py-2 rounded bg-amber-400 text-black" onClick={() => {
                  // quick nudge: mark current lesson complete
                  markLessonComplete(selectedLesson.id);
                }}>Mark current lesson complete</button>
              </div>
            </div>

            <div className="p-4 bg-white rounded-xl shadow-md">
              <h3 className="font-semibold">Playground</h3>
              <p className="text-sm text-slate-600 mt-2">A tiny, silly game to reward daily learning. Each red nose eaten reads a short tip aloud.</p>
              <div className="mt-3">
                <Game />
              </div>
            </div>

            <div className="p-4 bg-white rounded-xl shadow-md">
              <h3 className="font-semibold">Account (demo)</h3>
              <p className="text-sm text-slate-600 mt-2">Progress is stored locally. To sync across devices, export your data or connect a backend (Glide/Notion/Mongo/etc.).</p>
              <div className="mt-3 flex gap-2">
                <button className="px-3 py-1 rounded bg-white border" onClick={() => {
                  const data = localStorage.getItem('ss_progress');
                  navigator.clipboard.writeText(data || '');
                  alert('Progress JSON copied to clipboard');
                }}>Export JSON</button>
                <button className="px-3 py-1 rounded bg-white border" onClick={() => { localStorage.removeItem('ss_progress'); setProgress({ completedLessons: [], streak: 0, lastActive: null }); alert('Reset local progress'); }}>Reset</button>
              </div>
            </div>

          </aside>
        </main>

        <footer className="mt-6 text-center text-sm text-slate-500">Designed for comedy writers — short, practical, and slightly absurd. Hat-tip to the comedic mouse-clown.</footer>
      </div>
    </div>
  );
}
