(() => {
  const $ = (selector) => document.querySelector(selector);
  const elements = {
    homeScore: $("#home-score"),
    awayScore: $("#away-score"),
    inning: $("#inning-label"),
    balls: $("#balls"),
    strikes: $("#strikes"),
    outs: $("#outs"),
    field: $("#field"),
    fieldMessage: $("#field-message"),
    pitchBall: $("#pitch-ball"),
    pitchButton: $("#pitch-button"),
    swingButton: $("#swing-button"),
    hint: $("#control-hint"),
    baseStatus: $("#base-status"),
    lastPlay: $("#last-play"),
    atBats: $("#at-bats"),
    hits: $("#hits"),
    homeRuns: $("#home-runs"),
    average: $("#batting-average"),
    authDialog: $("#auth-dialog"),
    authForm: $("#auth-form"),
    authEmail: $("#auth-email"),
    authPassword: $("#auth-password"),
    authStatus: $("#auth-status"),
    authSubmit: $("#auth-submit"),
    authSwitch: $("#auth-switch"),
    accountOpen: $("#account-open"),
    toast: $("#toast")
  };

  const state = {
    inning: 1,
    half: "top",
    outs: 0,
    balls: 0,
    strikes: 0,
    bases: [false, false, false],
    scores: { home: 0, away: 0 },
    atBats: 0,
    hits: 0,
    homeRuns: 0,
    pitching: false,
    gameOver: false,
    pitchStartedAt: 0,
    pitchTimer: null,
    mode: "login",
    supabase: null,
    session: null,
    toastTimer: null
  };

  function showMessage(message, tone = "") {
    elements.fieldMessage.textContent = message;
    elements.fieldMessage.className = `field-message${tone ? ` ${tone}` : ""}`;
  }

  function currentScore() {
    return state.half === "top" ? "home" : "away";
  }

  function update() {
    elements.homeScore.textContent = state.scores.home;
    elements.awayScore.textContent = state.scores.away;
    elements.inning.textContent = `${state.half === "top" ? "TOP" : "BOT"} ${state.inning}`;
    elements.balls.textContent = state.balls;
    elements.strikes.textContent = state.strikes;
    elements.outs.textContent = state.outs;
    elements.atBats.textContent = state.atBats;
    elements.hits.textContent = state.hits;
    elements.homeRuns.textContent = state.homeRuns;
    elements.average.textContent = state.atBats
      ? (state.hits / state.atBats).toFixed(3).replace(/^0/, "")
      : ".000";

    for (let index = 0; index < 3; index += 1) {
      const base = $(`#base-${["first", "second", "third"][index]}`);
      const miniBase = $(`#mini-${["first", "second", "third"][index]}`);
      base.classList.toggle("occupied", state.bases[index]);
      miniBase.classList.toggle("occupied", state.bases[index]);
    }

    const runners = state.bases.flatMap((occupied, index) => occupied ? [`${index + 1}루`] : []);
    elements.baseStatus.textContent = runners.length ? `${runners.join(" · ")} 주자` : "주자 없음";
    elements.pitchButton.disabled = state.pitching || state.gameOver;
    elements.swingButton.disabled = !state.pitching || state.gameOver;
    elements.hint.textContent = state.gameOver
      ? "새 경기를 시작해 다시 도전하세요."
      : state.pitching
        ? "공이 들어오고 있어요. 지금 스윙!"
        : "투구를 시작하고 타이밍에 맞춰 스윙하세요.";
  }

  function finishAtBat() {
    state.balls = 0;
    state.strikes = 0;
  }

  function addOut(play) {
    state.outs += 1;
    finishAtBat();
    elements.lastPlay.textContent = play;
    if (state.outs === 3) {
      state.outs = 0;
      state.bases = [false, false, false];
      if (state.half === "top") {
        state.half = "bottom";
        showMessage("공수 교대! 이제 쬐mi 석의 공격이에요.");
        elements.lastPlay.textContent = "3아웃, 공수 교대";
      } else if (state.inning === 9) {
        endGame();
        return;
      } else {
        state.half = "top";
        state.inning += 1;
        showMessage(`${state.inning}회 초! 새 이닝이 시작됐어요.`);
        elements.lastPlay.textContent = `3아웃, ${state.inning}회 시작`;
      }
    } else {
      showMessage(play, "bad");
    }
    update();
  }

  function advanceRunners(distance) {
    const scoreKey = currentScore();
    for (let index = state.bases.length - 1; index >= 0; index -= 1) {
      if (!state.bases[index]) continue;
      const destination = index + distance;
      if (destination >= 3) {
        state.scores[scoreKey] += 1;
      } else {
        state.bases[destination] = true;
      }
      state.bases[index] = false;
    }

    if (distance >= 4) {
      state.scores[scoreKey] += 1;
      state.bases = [false, false, false];
    } else {
      state.bases[distance - 1] = true;
    }
  }

  function walk() {
    if (state.bases[0]) {
      if (state.bases[1]) {
        if (state.bases[2]) state.scores[currentScore()] += 1;
        state.bases[2] = true;
      }
      state.bases[1] = true;
    }
    state.bases[0] = true;
    finishAtBat();
    elements.lastPlay.textContent = "볼넷으로 출루!";
    showMessage("볼넷! 타자가 1루로 출루합니다.", "good");
    update();
  }

  function recordHit(distance, label) {
    state.hits += 1;
    advanceRunners(distance);
    finishAtBat();
    elements.lastPlay.textContent = label;
    showMessage(label, "good");
    if (distance >= 4) state.homeRuns += 1;
    update();
  }

  function endGame() {
    state.gameOver = true;
    state.pitching = false;
    window.clearTimeout(state.pitchTimer);
    const result = state.scores.home === state.scores.away
      ? "무승부"
      : state.scores.home > state.scores.away
        ? "쬐mi 석 승리!"
        : "라이벌즈 승리";
    showMessage(`경기 종료 · ${result}`, "good");
    elements.lastPlay.textContent = `${state.scores.home} : ${state.scores.away} · ${result}`;
    update();
    saveGameResult();
  }

  async function saveGameResult() {
    if (!state.supabase || !state.session) return;
    const { error } = await state.supabase.from("game_results").insert({
      user_id: state.session.user.id,
      team_name: "쬐mi 석",
      runs: state.scores.home
    });
    if (error) {
      showToast(`경기 기록 저장 실패: ${error.message}`);
      return;
    }
    showToast("경기 기록이 저장되었어요.");
  }

  function calledPitch() {
    state.pitching = false;
    const wasBall = Math.random() < 0.32;
    if (wasBall) {
      state.balls += 1;
      if (state.balls === 4) {
        walk();
      } else {
        showMessage("볼! 스트라이크 존을 벗어났어요.");
      }
    } else {
      state.strikes += 1;
      if (state.strikes === 3) {
        state.atBats += 1;
        addOut("루킹 삼진!");
      } else {
        showMessage("스트라이크!");
      }
    }
    update();
  }

  function startPitch() {
    if (state.pitching || state.gameOver) return;
    state.pitching = true;
    state.pitchStartedAt = performance.now();
    elements.pitchBall.classList.remove("flying");
    void elements.pitchBall.offsetWidth;
    elements.pitchBall.classList.add("flying");
    showMessage("공이 온다… 타이밍을 맞춰!");
    update();
    state.pitchTimer = window.setTimeout(calledPitch, 1450);
  }

  function swing() {
    if (!state.pitching || state.gameOver) return;
    window.clearTimeout(state.pitchTimer);
    state.pitching = false;
    elements.pitchBall.classList.remove("flying");
    const batter = $(".batter");
    batter.classList.add("swinging");
    window.setTimeout(() => batter.classList.remove("swinging"), 320);

    const timing = performance.now() - state.pitchStartedAt;
    const difference = Math.abs(timing - 850);
    if (timing < 360 || timing > 1310) {
      state.strikes += 1;
      if (state.strikes === 3) {
        state.atBats += 1;
        addOut("헛스윙 삼진!");
      } else {
        showMessage("헛스윙! 타이밍이 맞지 않았어요.", "bad");
      }
      update();
      return;
    }

    if (difference < 125) {
      const roll = Math.random();
      if (roll < 0.13) {
        state.atBats += 1;
        recordHit(4, "쾅! 담장을 넘기는 홈런!");
      } else if (roll < 0.23) {
        state.atBats += 1;
        recordHit(2, "장타! 2루타!");
      } else if (roll < 0.72) {
        state.atBats += 1;
        recordHit(1, "깨끗한 안타!");
      } else {
        state.atBats += 1;
        addOut("잘 맞은 타구, 아쉽게 아웃!");
      }
    } else if (difference < 270) {
      if (Math.random() < 0.68) {
        if (state.strikes < 2) state.strikes += 1;
        showMessage("파울! 타이밍이 살짝 늦었어요.");
      } else {
        state.atBats += 1;
        addOut("빗맞은 타구, 아웃!");
      }
    } else {
      state.strikes += 1;
      if (state.strikes === 3) {
        state.atBats += 1;
        addOut("헛스윙 삼진!");
      } else {
        showMessage("헛스윙! 조금 더 기다려봐요.", "bad");
      }
    }
    update();
  }

  function resetGame() {
    window.clearTimeout(state.pitchTimer);
    state.inning = 1;
    state.half = "top";
    state.outs = 0;
    state.balls = 0;
    state.strikes = 0;
    state.bases = [false, false, false];
    state.scores = { home: 0, away: 0 };
    state.atBats = 0;
    state.hits = 0;
    state.homeRuns = 0;
    state.pitching = false;
    state.gameOver = false;
    elements.pitchBall.classList.remove("flying");
    elements.lastPlay.textContent = "경기가 시작되었습니다.";
    showMessage("플레이 볼! 투구 시작을 눌러주세요.");
    update();
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => elements.toast.classList.remove("visible"), 3800);
  }

  function setAuthStatus(message, isError = false) {
    elements.authStatus.textContent = message;
    elements.authStatus.classList.toggle("error", isError);
  }

  function setAuthMode(mode) {
    state.mode = mode;
    const signingUp = mode === "signup";
    $("#auth-title").textContent = signingUp ? "새로운 시즌을 시작해요." : "다시 만나서 반가워요.";
    elements.authSubmit.textContent = signingUp ? "회원가입" : "로그인";
    elements.authSwitch.innerHTML = signingUp
      ? "이미 계정이 있으신가요? <strong>로그인</strong>"
      : "계정이 없으신가요? <strong>회원가입</strong>";
    elements.authPassword.autocomplete = signingUp ? "new-password" : "current-password";
    setAuthStatus("");
  }

  async function initAuth() {
    const config = window.SUPABASE_CONFIG;
    if (!config?.url || !config?.anonKey) {
      updateAccountButton();
      return;
    }
    if (!window.supabase?.createClient) {
      try {
        await loadSupabaseSdk();
      } catch (error) {
        updateAccountButton();
        showToast(`로그인 연결 실패: ${error.message}`);
        return;
      }
    }
    state.supabase = window.supabase.createClient(config.url, config.anonKey);
    const { data, error } = await state.supabase.auth.getSession();
    if (error) {
      showToast(`로그인 상태를 확인하지 못했어요: ${error.message}`);
      return;
    }
    state.session = data.session;
    updateAccountButton();
    state.supabase.auth.onAuthStateChange((_event, session) => {
      state.session = session;
      updateAccountButton();
    });
  }

  function updateAccountButton() {
    if (!state.session) {
      elements.accountOpen.textContent = "로그인";
      elements.accountOpen.removeAttribute("title");
      return;
    }
    const email = state.session.user.email || "플레이어";
    elements.accountOpen.textContent = "로그아웃";
    elements.accountOpen.title = email;
  }

  function loadSupabaseSdk() {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Supabase SDK를 불러오지 못했습니다."));
      document.head.append(script);
    });
  }

  async function handleAccountClick() {
    if (!state.supabase || !state.session) {
      setAuthMode("login");
      elements.authDialog.showModal();
      return;
    }
    const { error } = await state.supabase.auth.signOut();
    if (error) {
      showToast(`로그아웃 실패: ${error.message}`);
      return;
    }
    showToast("로그아웃했어요.");
  }

  async function submitAuth(event) {
    event.preventDefault();
    if (!state.supabase) {
      setAuthStatus("Supabase 연결 정보가 아직 설정되지 않았어요. README의 설정 방법을 확인해주세요.", true);
      return;
    }
    const email = elements.authEmail.value.trim();
    const password = elements.authPassword.value;
    const signingUp = state.mode === "signup";
    elements.authSubmit.disabled = true;
    setAuthStatus(signingUp ? "계정을 만들고 있어요…" : "로그인 중이에요…");

    const result = signingUp
      ? await state.supabase.auth.signUp({ email, password })
      : await state.supabase.auth.signInWithPassword({ email, password });

    elements.authSubmit.disabled = false;
    if (result.error) {
      setAuthStatus(result.error.message, true);
      return;
    }
    if (signingUp && !result.data.session) {
      setAuthStatus("가입 확인 메일을 보냈어요. 이메일 인증 후 로그인해주세요.");
      return;
    }
    elements.authDialog.close();
    elements.authForm.reset();
    setAuthStatus("");
    showToast(signingUp ? "가입했어요. 첫 경기를 시작해보세요!" : "로그인했어요. 경기 기록을 저장할 수 있어요!");
  }

  elements.pitchButton.addEventListener("click", startPitch);
  elements.swingButton.addEventListener("click", swing);
  elements.accountOpen.addEventListener("click", handleAccountClick);
  elements.field.addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    if (state.pitching) swing();
  });
  $("#reset-button").addEventListener("click", resetGame);
  $("#auth-close").addEventListener("click", () => elements.authDialog.close());
  elements.authSwitch.addEventListener("click", () => setAuthMode(state.mode === "login" ? "signup" : "login"));
  elements.authForm.addEventListener("submit", submitAuth);
  elements.authDialog.addEventListener("click", (event) => {
    if (event.target === elements.authDialog) elements.authDialog.close();
  });

  update();
  initAuth();
})();
