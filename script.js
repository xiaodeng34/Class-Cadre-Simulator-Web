(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* 顶部导航与移动菜单 */
  const header = $("#site-header");
  const menuToggle = $("#menu-toggle");
  const mobileNav = $("#mobile-nav");

  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "打开导航菜单");
    mobileNav.hidden = true;
    document.body.classList.remove("menu-open");
  };

  menuToggle.addEventListener("click", () => {
    const willOpen = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(willOpen));
    menuToggle.setAttribute("aria-label", willOpen ? "关闭导航菜单" : "打开导航菜单");
    mobileNav.hidden = !willOpen;
    document.body.classList.toggle("menu-open", willOpen);
  });

  $$("a", mobileNav).forEach((link) => link.addEventListener("click", closeMenu));
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileNav.hidden) {
      closeMenu();
      menuToggle.focus();
    }
  });

  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 16);
  }, { passive: true });

  /* 滚动入场与当前导航高亮 */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    revealEls.forEach((el) => revealObserver.observe(el));

    const navLinks = $$(".outline-nav a, a.outline-extra, .tablet-outline a");
    const sectionIds = [...new Set(navLinks.map((link) => link.getAttribute("href")).filter(Boolean))];
    const sections = sectionIds.map((id) => $(id)).filter(Boolean);
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
          });
        }
      });
    }, { rootMargin: "-25% 0px -60% 0px" });
    sections.forEach((section) => sectionObserver.observe(section));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }

  /* 首屏普通事件 / 沉浸对话切换 */
  const sceneModes = $$(".scene-mode");
  const normalLayer = $("#hero-normal-layer");
  const dialogueLayer = $("#hero-dialogue-layer");
  const heroPortrait = $("#hero-portrait");
  const heroBubble = $("#hero-bubble");

  sceneModes.forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.dataset.mode;
      sceneModes.forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      const isDialogue = mode === "dialogue";
      normalLayer.hidden = isDialogue;
      dialogueLayer.hidden = !isDialogue;
      heroPortrait.src = isDialogue ? "assets/portraits/classmate2-1.png" : "assets/portraits/classmate1-1.png";
      heroPortrait.alt = isDialogue ? "沉浸对话角色立绘" : "男同学立绘";
      heroBubble.textContent = isDialogue ? "就这一次……行不？" : "早读纪律，记还是不记？";
      $(".stage-character").style.bottom = isDialogue ? "236px" : "174px";
    });
  });

  /* 走钢丝反向压力滑杆 */
  const balanceSlider = $("#balance-slider");
  const balanceOutput = $("#balance-output");
  const balancePeerVal = $("#balance-peer-val");
  const balanceTeacherVal = $("#balance-teacher-val");
  const balancePeerBar = $("#balance-peer-bar");
  const balanceTeacherBar = $("#balance-teacher-bar");
  const balanceVerdict = $("#balance-verdict");

  const updateBalance = () => {
    const value = Number(balanceSlider.value);
    const peer = Math.round(20 + (100 - value) * 0.76);
    const teacher = Math.round(20 + value * 0.76);
    balanceOutput.textContent = `${value}%`;
    balancePeerVal.textContent = peer;
    balanceTeacherVal.textContent = teacher;
    balancePeerBar.style.width = `${peer}%`;
    balanceTeacherBar.style.width = `${teacher}%`;

    const peerHigh = peer >= 80;
    const teacherHigh = teacher >= 80;
    if (peerHigh || teacherHigh) {
      balanceVerdict.classList.add("warn");
      balanceVerdict.classList.remove("neutral");
      if (peerHigh && teacherHigh) {
        balanceVerdict.textContent = "双面夹击：同学觉得你太受欢迎，老师也不放心把班交给你。";
      } else if (peerHigh) {
        balanceVerdict.textContent = `反向压力触发：同学好感 ${peer} ≥ 80 ——「老师觉得你管不住班」。`;
      } else {
        balanceVerdict.textContent = `反向压力触发：老师信任 ${teacher} ≥ 80 ——「同学觉得你是眼线」。`;
      }
    } else {
      balanceVerdict.classList.remove("warn");
      balanceVerdict.classList.add("neutral");
      balanceVerdict.textContent = value < 38
        ? "同学开始把你当自己人，但老师那边已经悄悄记了一笔。"
        : value > 62
          ? "老师看你还算顺眼，只是教室里看你的眼神多了几分疏远。"
          : "暂时相安无事——但真正的班级里，从来没有这么巧的 50:50。";
    }
  };
  balanceSlider.addEventListener("input", updateBalance);

  /* 两难抉择演示 */
  const initialStats = { peer: 40, grade: 60, chinese: 40, math: 40, rep: 20 };
  let labStats = { ...initialStats };
  let currentScenarioIndex = 0;
  let currentScenarioKey = "note";

  const statLabels = {
    peer: "同学好感",
    grade: "成绩",
    chinese: "语文好感",
    math: "数学好感",
    rep: "声望"
  };

  const scenarios = {
    note: {
      week: "第 2 周 · 周三 · 早读",
      speaker: "同桌 · 林晓",
      portrait: "assets/portraits/classmate2-1.png",
      text: "“完了完了，我刚传过去的纸条掉到讲台边了……语文老师正往下看。你坐过道，帮不帮我踢到桌底下去？”",
      options: [
        {
          label: "如实把名字写进值日表 —— 规矩就是规矩",
          deltas: { peer: -15, chinese: 10, math: 10, rep: 3 },
          reply: "语文老师当场点了林晓的名字。教室里安静得可怕，下课时同桌把椅子往旁边挪了挪；但办公室里的老师记住了你的认真。",
          flag: "结算回响：老师信任上升；同学好感 -15。有些裂痕不会立刻写进数值，但会留在选票里。"
        },
        {
          label: "抬脚把纸条踢进桌底 —— 就这一次",
          deltas: { peer: 10, chinese: -5, math: -5 },
          reply: "纸条被你靴尖一拨，正好滑进暖气片的缝隙。林晓长出了一口气，用口型说了声“谢了”。只是讲台上，语文老师意味深长地看了你一眼。",
          flag: "埋下隐藏标记：「包庇过挚友」—— 它不会现在发作，但 1–3 周后可能回来找你。"
        },
        {
          label: "突然举手问一道题，替所有人岔开注意力",
          deltas: { grade: -5, rep: 5, peer: 4 },
          reply: "全班都转过头来看你这个“上课积极份子”，纸条风波暂时被糊弄过去。代价是你被迫当着全班的面，读完了一道自己根本没看懂的阅读理解。",
          flag: "未触发严重标记，但你的声望和课堂印象被重新摆上了天平。"
        }
      ]
    },
    exam: {
      week: "第 4 周 · 周五 · 数学小测",
      speaker: "后桌 · 陈默",
      portrait: "assets/portraits/classmate1-1.png",
      text: "“组长，借我抄最后一道大题……监考老师去后面擦黑板了！就给我看一眼，回头轮到你值周我帮你顶！”",
      options: [
        {
          label: "把纸条交给监考老师，当场说明来源",
          deltas: { math: 10, chinese: 8, peer: -12, grade: 5 },
          reply: "小测秩序立刻严了起来，后桌被罚站到走廊。数学老师在你的卷子上多打了一个勾，而放学路上的小团体里，已经没人跟你打招呼。",
          flag: "埋下隐藏标记：「公开批评过某人」—— 之后相关同学的冲突选项可能变得激进。"
        },
        {
          label: "把纸条塞进自己口袋，假装没收到",
          deltas: { peer: 8, math: -8, grade: -10 },
          reply: "你把纸条攥进手心，成绩勉强维持在中游。后桌感激地冲你点头，可邻座同学的眼神让你怀疑：这一幕是不是已经被人看见了？",
          flag: "风险标记：「考试作弊目击」—— 一次未核实的目击，也可能在期终前发酵。"
        },
        {
          label: "推推眼镜继续写卷子，两不相帮",
          deltas: { grade: 5, math: 3, peer: -5 },
          reply: "你埋头把最后一道题算了出来。小测成绩不错，老师没找你麻烦；只是回到座位时，后桌冷冷地撞了一下你的椅背。",
          flag: "延迟标记：「连续跳过社交」—— 跳过麻烦是有代价的，关系会自己降温。"
        }
      ]
    },
    lunch: {
      week: "第 6 周 · 周二 · 午休大厅",
      speaker: "资本家 · 钱有财",
      portrait: "assets/portraits/capitalist.png",
      text: "“新来的值日组长？辛苦辛苦。这条窗口队伍我包了，你让后面那十几个同学去隔壁窗口排——听说你下周还想评优？”",
      options: [
        {
          label: "当众搬出班级公约：谁都不能搞特殊",
          deltas: { rep: 10, peer: 4, chinese: -4 },
          reply: "排队的人群里响起几声叫好，资本家收起笑容退回了座位。消息传到老师耳朵里时，却变成了一句：“这么点小事都要闹大？”",
          flag: "触发标记倾向：「搬老师压过人」的变体——声望赢了面子，部分老师觉得你不懂得变通。"
        },
        {
          label: "先卖个人情放他进去，再让队伍往前挪",
          deltas: { peer: -8, chinese: 5, math: 5, rep: -4 },
          reply: "队伍确实流动快了一点，资本家临走前拍了拍你的肩膀。可排在后面的同学看得清清楚楚：规则在有些人面前，原来是可以商量的。",
          flag: "未公开标记：「人情往来」—— 资本家的好感上升了，而平民记住了这次退让。"
        },
        {
          label: "提议按学习小组分批打饭，所有人重新排",
          deltas: { grade: 5, rep: 6, peer: -4 },
          reply: "你拿出一套按小组分批的新流程，花了二十分钟才把乱哄哄的队伍理顺。有人嫌你折腾，但更多同学发现，新办法明天也许还能用。",
          flag: "职位权限体现：改变规则比讨好单个人更慢，却可能带来更持久的秩序。"
        }
      ]
    }
  };

  const scenarioKeys = Object.keys(scenarios);
  const labWeek = $("#lab-week");
  const labPortrait = $("#lab-portrait");
  const labSpeaker = $("#lab-speaker");
  const labText = $("#lab-text");
  const labOptions = $("#lab-options");
  const labReply = $("#lab-reply");
  const labReplyTitle = $("#lab-reply-title");
  const labDeltas = $("#lab-deltas");
  const labReplyText = $("#lab-reply-text");
  const labFlag = $("#lab-flag");
  const labNext = $("#lab-next");

  const renderStats = () => {
    $$(".lab-stat").forEach((item) => {
      const key = item.dataset.stat;
      const value = labStats[key];
      $(".lab-stat-head b", item).textContent = value;
      $(".stat-fill", item).style.width = `${value}%`;
    });
  };

  const renderScenario = (key, animatePortrait = true) => {
    currentScenarioKey = key;
    const scenario = scenarios[key];
    currentScenarioIndex = scenarioKeys.indexOf(key);

    $$(".scenario-tab").forEach((tab) => {
      const active = tab.dataset.scenario === key;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    labWeek.textContent = scenario.week;
    labSpeaker.textContent = scenario.speaker;
    if (animatePortrait) {
      labPortrait.style.opacity = "0.35";
      setTimeout(() => {
        labPortrait.src = scenario.portrait;
        labPortrait.alt = `${scenario.speaker}立绘`;
        labPortrait.style.opacity = "1";
      }, 140);
    } else {
      labPortrait.src = scenario.portrait;
      labPortrait.alt = `${scenario.speaker}立绘`;
    }
    labText.textContent = scenario.text;
    labReply.hidden = true;
    labOptions.hidden = false;
    labOptions.innerHTML = "";

    scenario.options.forEach((option) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.textContent = option.label;
      btn.addEventListener("click", () => chooseOption(option));
      labOptions.appendChild(btn);
    });
  };

  const chooseOption = (option) => {
    labDeltas.innerHTML = "";
    Object.entries(option.deltas).forEach(([key, delta]) => {
      const before = labStats[key];
      labStats[key] = Math.max(0, Math.min(100, before + delta));
      const realDelta = labStats[key] - before;

      const chip = document.createElement("span");
      chip.className = realDelta >= 0 ? "positive" : "negative";
      chip.textContent = `${statLabels[key]} ${realDelta > 0 ? "+" : ""}${realDelta}`;
      labDeltas.appendChild(chip);

      const card = $(`.lab-stat[data-stat="${key}"]`);
      if (card && realDelta !== 0) {
        card.classList.remove("flash-up", "flash-down");
        void card.offsetWidth;
        card.classList.add(realDelta > 0 ? "flash-up" : "flash-down");
        const float = document.createElement("span");
        float.className = `float-delta ${realDelta > 0 ? "plus" : "minus"}`;
        float.textContent = `${realDelta > 0 ? "+" : ""}${realDelta}`;
        card.appendChild(float);
        setTimeout(() => {
          float.remove();
          card.classList.remove("flash-up", "flash-down");
        }, 1300);
      }
    });

    renderStats();
    labOptions.hidden = true;
    labReply.hidden = false;
    labReplyTitle.textContent = "数值结算 · 后果已记录";
    labReplyText.textContent = option.reply;
    labFlag.textContent = option.flag;

    const peerAlert = labStats.peer >= 80;
    const teacherAvg = (labStats.chinese + labStats.math) / 2;
    if (peerAlert || teacherAvg >= 80) {
      labFlag.textContent += peerAlert
        ? " ⚠ 额外压力：同学好感已达 80 以上，老师开始质疑你管不住班。"
        : " ⚠ 额外压力：总老师信任已达 80 以上，同学开始把你当成眼线。";
    }
  };

  $$(".scenario-tab").forEach((tab) => {
    tab.addEventListener("click", () => renderScenario(tab.dataset.scenario));
  });

  $("#lab-reset").addEventListener("click", () => {
    labStats = { ...initialStats };
    renderStats();
    renderScenario(currentScenarioKey, false);
    showToast("五维数值已恢复到起始状态");
  });

  labNext.addEventListener("click", () => {
    const nextKey = scenarioKeys[(currentScenarioIndex + 1) % scenarioKeys.length];
    renderScenario(nextKey);
  });

  renderScenario("note", false);

  /* 职位筛选与详情 */
  const positionDetails = [
    ["差生 · Lv.0 下层（7 人）", "班级职位表的最底端，共 7 个名额。不是永远翻不了身——普通模式下降职有缓冲、可补救、可逆袭。"],
    ["平民 · Lv.1 中等（16 人）", "加入学习委员后，平民名额由 18 调整为 16（加上其他职位总编制保持 40）。大多数同学从这里开始观察班干部的每一次站队。"],
    ["资本家 · 特殊固定职位（1 人）", "班里的固定职位而非随机路人，有名字、独立好感与专属立绘；课间出现在大厅，点击可打开资本家面板。"],
    ["语文 / 数学组长 · Lv.2 中上层（各 3 人）", "你故事开始的地方。从组长做起，处理日常琐事、攒同学好感，也开始面对来自老师的考验。"],
    ["学习委员 · Lv.3 中上层（1 人）", "0.2 版本新增职位，中上层、3 级、名额 1 人。它的加入挤占了一个平民名额，让中层职位的竞争更紧张。"],
    ["纪律 / 体育 / 文艺 / 心理委员 · Lv.3（各 1 人）", "常规班委职位，每人只有 1 个名额。不同职位会在冲突和事件中提供不同的权限与可选策略。"],
    ["语文 / 数学课代表 · Lv.4 上层（各 1 人）", "进入上层职位，与老师日常接触更密切——也意味着同学与你的距离更容易被重新解读。"],
    ["副班长 · Lv.5 上层（2 人）", "距离最高权力只差一步。学期第 3 / 5 / 7 / 8 周的选举窗口，是向上冲击的关键节点。"],
    ["大班长 · Lv.6 顶层（1 人）", "全班唯一的顶层席位。能不能坐稳，不只取决于成绩，还取决于你一路攒下的好感、声望与那些埋下的标记。"]
  ].reverse();

  // 职位从高到低排列：大班长在最上方，详情索引同步倒序对应
  const positionList = $("#position-list");
  const positionRows = $$(".position-row").reverse();
  positionRows.forEach((row) => positionList.appendChild(row));
  positionRows.forEach((row, index) => {
    row.addEventListener("click", () => {
      positionRows.forEach((item) => item.classList.remove("selected"));
      row.classList.add("selected");
      const [title, desc] = positionDetails[index];
      $("#position-detail").innerHTML = `<strong>${title}</strong><p>${desc}</p>`;
    });
  });

  $$(".tier-filter").forEach((filterBtn) => {
    filterBtn.addEventListener("click", () => {
      const tier = filterBtn.dataset.tier;
      $$(".tier-filter").forEach((btn) => btn.classList.toggle("active", btn === filterBtn));
      positionRows.forEach((row) => {
        const rowTier = row.dataset.tier;
        const show = tier === "all" || rowTier === tier || (tier === "mid" && rowTier === "mid");
        row.hidden = !show;
      });
    });
  });

  /* 存档码格式示例复制 */
  const toast = $("#toast");
  let toastTimer = null;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  $("#copy-demo-code").addEventListener("click", async () => {
    const versionText = "Alpha0.9";
    try {
      await navigator.clipboard.writeText(versionText);
      showToast("已复制版本号 Alpha0.9");
    } catch {
      showToast("当前版本：Alpha0.9");
    }
  });

  /* Alpha0.9 选项页预览小交互 */
  const motionSwitch = $("#demo-low-motion");
  if (motionSwitch) {
    motionSwitch.addEventListener("click", () => {
      const on = motionSwitch.getAttribute("aria-pressed") !== "true";
      motionSwitch.setAttribute("aria-pressed", String(on));
      $("#demo-low-motion-label").textContent = on ? "开启" : "关闭";
    });
    $("#demo-volume").addEventListener("input", (event) => {
      $("#demo-volume-label").textContent = `${event.target.value}%`;
    });
  }

  /* Alpha0.9 实机一致战斗演示（对齐 scripts/system/Battle.gd、battle_core.gd 与 data/battle.json） */
  const B_TELLS = {
    attack: ["对方身子前倾，像是要顶回来。", "对方嘴角一撇，准备还嘴。", "对方抬手指向你，看来要出手。"],
    block: ["对方抱起胳膊，摆出稳守的架势。", "对方不急着开口，像是要先稳住。", "对方往后一靠，打算看你怎么说。"],
    heavy: ["对方深吸一口气，脸色沉了下来——要出重手了！", "对方攥紧拳头，声音陡然压低——这是重手的前兆！"],
    exposed: ["对方被噎得说不出话，露出了破绽！", "对方节奏乱了，一时接不上话——破绽！"]
  };
  const B_INTENT_NAMES = { attack: "普攻", block: "格挡", heavy: "重手", exposed: "破绽", "": "—" };
  const B_ACTIONS = {
    attack: { name: "普攻", desc: "顶回去：试探对方，压住破绽，也可能被格挡白费劲" },
    block: { name: "格挡", desc: "稳住：挡下这回合；对方没出手就是白怂一回合" },
    ult: { name: "大招", desc: "翻脸：气势攒满才能用，一击改局势，用完就虚" },
    brokenBlock: { name: "稳住", desc: "破防自救：挡下这回合，找回一口气，摆脱破防" },
    force: { name: "硬顶", desc: "破防自救：带伤顶回去，打乱对方，摆脱破防" }
  };

  const bState = {
    mode: "single",
    generation: 0,
    player: null,
    enemies: [],
    round: 1,
    maxRounds: 10,
    playerChoices: [],
    intents: [],
    tells: [],
    logs: [],
    busy: false,
    finished: false,
    winner: "",
    endReason: "",
    bursted: new Set()
  };

  const bStage = $("#game-battle-stage");
  const bCardsLayer = $("#gb-cards-layer");
  const bChoiceZone = $("#gb-choice-zone");
  const bResultBackdrop = $("#gb-result-backdrop");

  const bFmt = (value) => Math.abs(value - Math.round(value)) < 1e-6 ? String(Math.round(value)) : String(value);
  const bPick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const bClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const bCqw = (px) => `${(px / 19.2).toFixed(4)}cqw`;
  const bEsc = (str) => String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const bWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const bIsMulti = () => bState.enemies.length > 1;

  const bMakeSide = (name, job) => ({
    name, job, hp: 12, maxHp: 12, momentum: 0, maxMomentum: 3, broken: false, exposed: false
  });

  const bAddLog = (text, cls = "log-ink") => {
    bState.logs.push({ text, cls });
  };

  const bRenderLogs = () => {
    const visible = bState.logs.slice(-7);
    $("#gb-log-lines").innerHTML = visible.map((item) =>
      `<div class="gb-log-line ${item.cls}">${bEsc(item.text)}</div>`
    ).join("");
  };

  const bCircleSvg = (value, maxValue, caption, accent) => {
    const ratio = bClamp(value / Math.max(1, maxValue), 0, 1);
    const circumference = 2 * Math.PI * 38;
    const dash = (ratio * circumference).toFixed(2);
    const full = value + 0.001 >= maxValue;
    const discFill = full && caption === "气势" ? "#FFF8EC" : "#FFFDF8";
    const valueColor = value <= 0.001 ? "#5F6672" : "#23262D";
    return `<svg viewBox="0 0 104 104" style="width:${bCqw(Math.min(104, maxValue >= 0 ? 104 : 104))};height:${bCqw(104)}" aria-hidden="true">` +
      `<circle cx="52" cy="57" r="50" fill="rgba(60,45,20,0.035)"/>` +
      `<circle cx="52" cy="55" r="49" fill="rgba(60,45,20,0.08)"/>` +
      `<circle cx="52" cy="52" r="49" fill="${discFill}"/>` +
      `<circle cx="52" cy="52" r="48" fill="none" stroke="#D8CFBD" stroke-width="2"/>` +
      `<circle cx="52" cy="52" r="38" fill="none" stroke="#EFEAE0" stroke-width="6"/>` +
      (ratio > 0.001 ? `<circle cx="52" cy="52" r="38" fill="none" stroke="${accent}" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="${dash} ${circumference.toFixed(2)}" transform="rotate(-90 52 52)"/>` : "") +
      `<text x="52" y="55.6" text-anchor="middle" font-size="30" fill="${valueColor}">${bFmt(value)}</text>` +
      `<text x="52" y="78.5" text-anchor="middle" font-size="15" fill="#5F6672">${caption}</text>` +
      `</svg>`;
  };

  const bMeterPieceHtml = (pieceX, gw, value, max, caption, accent, labelText, isFull) => {
    const side = Math.min(gw * 0.72, 104);
    const svgMarkup = bCircleSvg(value, max, caption, accent)
      .replace(`width:${bCqw(104)}`, `width:${bCqw(side)}`)
      .replace(`height:${bCqw(104)}`, `height:${bCqw(side)}`);
    return `<div class="gb-meter-piece" data-burst-part="1" style="left:${bCqw(pieceX)};width:${bCqw(gw)}">${svgMarkup}<div class="gb-meter-caption${isFull ? " is-full" : ""}">${labelText}</div></div>`;
  };

  const bBuildCardSlot = (key, nameText, nameState, x, y, w, h, hp, maxHp, mom, isPlayer) => {
    const gw = isPlayer ? 176 : Math.min(176, (w - 56) * 0.5);
    const subGap = isPlayer ? 24 : 16;
    const x0 = (w - (gw * 2 + subGap)) * 0.5;
    const hpLabel = `立场 ${bFmt(hp)} / ${bFmt(maxHp)}`;
    const momFull = mom + 0.001 >= 3;
    const momLabel = `气势 ${bFmt(mom)} / 3${momFull ? "（已满）" : ""}`;
    return `<div class="gb-card-slot${isPlayer ? " is-player" : ""}" data-card-key="${key}" style="left:${bCqw(x)};top:${bCqw(y)};width:${bCqw(w)};height:${bCqw(h)}">` +
      `<div class="gb-card-bg" data-burst-part="1"></div>` +
      `<div class="gb-name-tag ${nameState}" data-burst-part="1">${bEsc(nameText)}</div>` +
      bMeterPieceHtml(x0, gw, hp, maxHp, "立场", "#C65353", hpLabel, false) +
      bMeterPieceHtml(x0 + gw + subGap, gw, mom, 3, "气势", "#D99A2B", momLabel, momFull) +
      `</div>`;
  };

  const bRenderCards = () => {
    let html = "";
    const p = bState.player;
    if (!bState.bursted.has("player")) {
      html += bBuildCardSlot("player", `${p.name} · ${p.job}`, "", 48, 122, 500, 204, p.hp, p.maxHp, p.momentum, true);
    }

    const count = bState.enemies.length;
    const areaX = 572, areaW = 1920 - areaX - 48;
    const cols = Math.min(Math.max(1, count), 4);
    const gap = cols >= 4 ? 20 : 24;
    const cardW = Math.min(560, (areaW - gap * (cols - 1)) / cols);

    bState.enemies.forEach((en, i) => {
      const key = `enemy-${i}`;
      if (bState.bursted.has(key)) return;
      const c = i % cols;
      const r = Math.floor(i / cols);
      const rowInGrid = Math.min(cols, count - r * cols);
      const rowTotal = cardW * rowInGrid + gap * (rowInGrid - 1);
      const rowX = areaX + (areaW - rowTotal) * 0.5;
      const posX = rowX + c * (cardW + gap);
      const posY = 122 + r * (204 + 16);
      const nameText = `${en.name} · ${en.job}${en.hp <= 0 ? "（已出局）" : en.exposed ? "【破绽】" : ""}`;
      const nameState = en.hp <= 0 ? "is-out" : en.exposed ? "is-exposed" : "";
      html += bBuildCardSlot(key, nameText, nameState, posX, posY, cardW, 204, en.hp, en.maxHp, en.momentum, false);
    });

    bCardsLayer.innerHTML = html;

    const rowsCount = count > 0 ? Math.ceil(count / cols) : 1;
    const maxBottom = 122 + rowsCount * 204 + Math.max(0, rowsCount - 1) * 16;
    const tellTop = maxBottom + 16;
    $("#gb-tell-panel").style.top = bCqw(tellTop);
    const zoneTop = Math.max(430, tellTop + 88);
    const zoneBottom = Math.max(zoneTop + 120, 1080 - 268);
    bChoiceZone.style.top = bCqw(zoneTop);
    bChoiceZone.style.height = bCqw(zoneBottom - zoneTop);
  };

  const bRenderHeaderAndTell = () => {
    const p = bState.player;
    $("#gb-round-label").textContent = `第 ${Math.min(bState.round, bState.maxRounds)} / ${bState.maxRounds} 回合 · 难度：普通`;
    $("#gb-broken-tag").hidden = !(p.broken && !bState.finished);

    const parts = [];
    bState.enemies.forEach((en, i) => {
      if (en.hp > 0 && bState.tells[i]) parts.push(`${en.name}：${bState.tells[i]}`);
    });
    $("#gb-tell-text").textContent = bState.finished
      ? "胜负已分，架势散了。"
      : `【读招】${parts.join(" ｜ ") || "场上只剩你一个人了"}`;
  };

  const bAvailableChoices = () => {
    const p = bState.player;
    if (p.broken) {
      return [
        { id: "block", label: `${B_ACTIONS.brokenBlock.name}（${B_ACTIONS.brokenBlock.desc}）【破防自救】` },
        { id: "force", label: `${B_ACTIONS.force.name}（${B_ACTIONS.force.desc}）【破防自救】` }
      ];
    }
    const ultReady = p.momentum + 0.001 >= 3;
    const ultSuffix = ultReady ? "【气势已满，可用】" : `【气势 ${bFmt(p.momentum)}/3，未满不可用】`;
    return [
      { id: "attack", label: `${B_ACTIONS.attack.name}（${B_ACTIONS.attack.desc}）` },
      { id: "block", label: `${B_ACTIONS.block.name}（${B_ACTIONS.block.desc}）` },
      { id: "ult", label: `${B_ACTIONS.ult.name}（${B_ACTIONS.ult.desc}）${ultSuffix}` }
    ];
  };

  const bRenderChoices = (disabled = false) => {
    if (bState.finished) {
      bChoiceZone.innerHTML = "";
      return;
    }
    bChoiceZone.innerHTML = bAvailableChoices().map((choice) =>
      `<button type="button" class="gb-choice-btn" data-action="${choice.id}"${disabled ? " disabled" : ""}>${bEsc(choice.label)}</button>`
    ).join("");
  };

  const bRenderAll = () => {
    bRenderCards();
    bRenderHeaderAndTell();
    bRenderLogs();
  };

  const bPrepareRound = () => {
    bState.intents = [];
    bState.tells = [];
    bState.enemies.forEach((en) => {
      if (en.hp <= 0) {
        bState.intents.push("");
        bState.tells.push("");
        return;
      }
      let intent = "attack";
      let tell = "";
      if (en.exposed) {
        intent = "exposed";
        tell = bPick(B_TELLS.exposed);
      } else if (en.momentum + 0.001 >= 3) {
        intent = "heavy";
        tell = pickHeavyTell();
      } else {
        let attackW = 0.65, blockW = 0.35;
        const last = bState.playerChoices[bState.playerChoices.length - 1];
        if (last === "attack") blockW *= 1.35;
        else if (last === "block") attackW *= 1.2;
        intent = Math.random() * (attackW + blockW) < blockW ? "block" : "attack";
        tell = bPick(B_TELLS[intent]);
      }
      bState.intents.push(intent);
      bState.tells.push(tell);
      bAddLog(`【读招】${en.name}：${tell}`, "log-blue");
    });
  };

  const pickHeavyTell = () => bPick(B_TELLS.heavy);

  const bResolveRound = (playerAction) => {
    const p = bState.player;
    const roundNo = bState.round;
    const playerWasBroken = p.broken;
    const momBefore = p.momentum;
    let playerMomGain = 0, playerMomLoss = 0;
    let blockGainDone = false, exposeGainDone = false;
    let enemyLossTotal = 0, playerLoss = 0;
    const incomingHits = bState.enemies.map(() => 0);
    const exposedNext = bState.enemies.map(() => false);
    const details = bState.enemies.map((en, i) => ({
      name: en.name,
      strategy: bState.intents[i] || "",
      strategyName: en.hp <= 0 ? "—" : (B_INTENT_NAMES[bState.intents[i]] || "—"),
      loss: 0, hp: en.hp, momentum: en.momentum
    }));
    const notes = [];

    bState.enemies.forEach((en, i) => {
      const eId = bState.intents[i];
      if (en.hp <= 0 || !eId) return;

      if (playerAction === "ult") {
        en.hp = Math.max(0, en.hp - 5);
        enemyLossTotal += 5;
        details[i].loss = 5;
        en.momentum = 0;
        en.exposed = false;
        return;
      }

      if (playerAction === "force") {
        en.hp = Math.max(0, en.hp - 2);
        enemyLossTotal += 2;
        details[i].loss = 2;
        en.exposed = false;
        return;
      }

      if (eId === "exposed") {
        if (playerAction === "attack") {
          en.hp = Math.max(0, en.hp - 3);
          enemyLossTotal += 3;
          details[i].loss = 3;
          if (!exposeGainDone) { playerMomGain += 1; exposeGainDone = true; }
          notes.push(`你抓住${en.name}露出的破绽，一口气压了下去（气势 +1）`);
        } else {
          notes.push(`${en.name}已经露出破绽，你却稳住了——白白错过机会`);
        }
      } else if (eId === "attack") {
        if (playerAction === "attack") {
          en.hp = Math.max(0, en.hp - 1);
          enemyLossTotal += 1;
          details[i].loss = 1;
          incomingHits[i] = 1;
          notes.push(`你与${en.name}互不相让，两边各掉了一点立场`);
        } else {
          if (!blockGainDone) { playerMomGain += 1; blockGainDone = true; }
          notes.push(`你稳稳挡下${en.name}的普攻，攒了一口气（气势 +1）`);
        }
      } else if (eId === "heavy") {
        en.momentum = 0;
        if (playerAction === "attack") {
          incomingHits[i] = 3;
          playerMomLoss += 1;
          notes.push(`你冒进撞上${en.name}的重手，吃了大亏，嘴也被噎住了（气势 -1）`);
        } else {
          if (!blockGainDone) { playerMomGain += 1; blockGainDone = true; }
          exposedNext[i] = true;
          notes.push(`你看准${en.name}的重手稳住挡下——对方露出破绽，你攒了一口气（气势 +1）`);
        }
      } else if (eId === "block") {
        if (playerAction === "attack") {
          playerMomLoss += 1;
          en.momentum = bClamp(en.momentum + 1, 0, 3);
          notes.push(`你的普攻被${en.name}稳稳格挡，白费劲，气势受挫（气势 -1）`);
        } else {
          if (!blockGainDone) { playerMomGain += 1; blockGainDone = true; }
          en.momentum = bClamp(en.momentum + 1, 0, 3);
          notes.push("你们都没出手，默契地各稳了一回合——双方各攒一口气");
        }
      }

      details[i].hp = en.hp;
      details[i].momentum = en.momentum;
    });

    if (playerAction === "force") {
      playerLoss = 1;
    } else if (playerAction === "ult") {
      playerLoss = 0;
    } else if (!bIsMulti()) {
      playerLoss = Math.min(4, incomingHits.reduce((sum, v) => sum + v, 0));
    } else {
      let hitCount = 0;
      incomingHits.forEach((v) => {
        if (v <= 0) return;
        playerLoss += hitCount === 0 ? v : 1;
        hitCount += 1;
      });
      if (playerLoss > 4) {
        playerLoss = 4;
        notes.push("围上来的人太多，你这一回合最多只能被压 4 点");
      }
    }

    p.hp = Math.max(0, p.hp - playerLoss);

    const newMomRaw = bClamp(momBefore + playerMomGain - playerMomLoss, 0, 3);
    let newMom = newMomRaw;
    let brokenNext = false;
    if (playerAction === "ult") {
      newMom = 0;
      brokenNext = true;
      notes.push("你撕破脸放出大招——用完就虚，气势归零");
    } else if (playerAction === "force") {
      newMom = Math.max(newMom, 1);
      brokenNext = false;
      notes.push("你带伤硬顶回去，找回了场子，摆脱破防");
    } else if (playerWasBroken) {
      newMom = Math.max(newMom, 1);
      brokenNext = false;
      notes.push("你稳住阵脚，找回一口气，摆脱了破防");
    } else if (newMom <= 0 && (momBefore > 0 || playerMomLoss > 0)) {
      brokenNext = true;
      notes.push("你的气势归零——破防了！下回合只能稳住 / 硬顶自救");
    }

    bState.enemies.forEach((en, i) => {
      en.exposed = en.hp <= 0 ? false : exposedNext[i];
      details[i].hp = en.hp;
      details[i].momentum = en.momentum;
      details[i].exposed = en.exposed;
    });
    p.momentum = newMom;
    bState.playerChoices.push(playerAction);

    const pDead = p.hp <= 0;
    const allEnemyDead = bState.enemies.every((en) => en.hp <= 0);
    let finished = false, winner = "", endReason = "";
    if (pDead && allEnemyDead) {
      finished = true; winner = "draw"; endReason = "同归于尽";
    } else if (pDead) {
      finished = true; winner = "enemy"; endReason = "你的立场值归零";
    } else if (allEnemyDead) {
      finished = true; winner = "player"; endReason = bIsMulti() ? "对方全员的立场值归零" : "对方的立场值归零";
    } else {
      bState.round += 1;
      if (bState.round > bState.maxRounds) {
        finished = true;
        endReason = `打满 ${bState.maxRounds} 回合`;
        const pRatio = p.hp / p.maxHp;
        const eRatio = bState.enemies.reduce((s, e) => s + e.hp, 0) / bState.enemies.reduce((s, e) => s + e.maxHp, 0);
        winner = pRatio > eRatio ? "player" : eRatio > pRatio ? "enemy" : "draw";
      }
    }

    bState.finished = finished;
    bState.winner = winner;
    bState.endReason = endReason;
    p.broken = finished ? false : brokenNext;

    const actionNames = { attack: "普攻", block: "格挡", ult: "大招", force: "硬顶" };
    const pActionName = actionNames[playerAction] || playerAction;

    if (!bIsMulti()) {
      const en = bState.enemies[0];
      bAddLog(`第 ${roundNo} 回合：你出「${pActionName}」，${en.name} 出「${details[0].strategyName}」`);
      notes.forEach((note) => bAddLog(`  · ${note}`));
      if (playerLoss > 0) bAddLog(`  你的立场值 -${bFmt(playerLoss)}`);
      if (enemyLossTotal > 0) bAddLog(`  对方立场值 -${bFmt(enemyLossTotal)}`);
      bAddLog(`  当前：你 立场 ${bFmt(p.hp)} / 12 ｜ 气势 ${bFmt(p.momentum)} / 3${p.broken ? "（破防）" : ""} ｜ 对方 立场 ${bFmt(en.hp)} / 12 ｜ 气势 ${bFmt(en.momentum)} / 3`);
    } else {
      bAddLog(`第 ${roundNo} 回合：你出「${pActionName}」，${bState.enemies.length} 个对手各有动作`);
      details.forEach((d, i) => {
        const wasDeadBefore = bState.bursted.has(`enemy-${i}`);
        let tag = "";
        if (d.loss > 0) tag = ` → 被你压住，-${bFmt(d.loss)}`;
        else if (incomingHits[i] > 0) tag = " → 压住了你";
        else if (d.hp <= 0 || wasDeadBefore) tag = "（已出局）";
        else if (d.exposed) tag = " → 露出破绽";
        bAddLog(`  · ${d.name} 出「${d.strategyName}」${tag}（立场 ${bFmt(d.hp)} / 12，气势 ${bFmt(d.momentum)} / 3）`);
      });
      notes.forEach((note) => bAddLog(`  · ${note}`));
      const totalHp = bState.enemies.reduce((s, e) => s + e.hp, 0);
      bAddLog(`  当前：你 立场 ${bFmt(p.hp)} / 12 ｜ 气势 ${bFmt(p.momentum)} / 3${p.broken ? "（破防）" : ""} ｜ 敌方合计 立场 ${bFmt(totalHp)} / ${12 * bState.enemies.length}`);
    }
  };

  const bLaunchBursts = (keys) => {
    const freshKeys = keys.filter((key) => !bState.bursted.has(key));
    if (!freshKeys.length) return Promise.resolve();

    const stageRect = bStage.getBoundingClientRect();
    const s = stageRect.width / 1920 || 1;
    freshKeys.forEach((key) => bState.bursted.add(key));

    const promises = [];
    freshKeys.forEach((key) => {
      const slot = bCardsLayer.querySelector(`[data-card-key="${key}"]`);
      if (!slot) return;
      const slotRect = slot.getBoundingClientRect();
      const centerX = slotRect.left - stageRect.left + slotRect.width / 2;
      const centerY = slotRect.top - stageRect.top + slotRect.height / 2;

      slot.querySelectorAll("[data-burst-part]").forEach((part) => {
        const r = part.getBoundingClientRect();
        const clone = part.cloneNode(true);
        clone.classList.add("gb-fx-piece");
        clone.style.inset = "auto";
        clone.style.left = bCqw((r.left - stageRect.left) / s);
        clone.style.top = bCqw((r.top - stageRect.top) / s);
        clone.style.width = bCqw(r.width / s);
        clone.style.height = bCqw(r.height / s);
        $("#gb-fx-layer").appendChild(clone);

        const pcx = r.left - stageRect.left + r.width / 2;
        const pcy = r.top - stageRect.top + r.height / 2;
        let dx = pcx - centerX, dy = pcy - centerY;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len; dy /= len;
        const isBacking = part.classList.contains("gb-card-bg");
        const vx = (dx * (isBacking ? 120 : 260) + (Math.random() - 0.5) * 140) * s;
        const vy = -(isBacking ? 230 : 380) * s * (0.85 + Math.random() * 0.3);
        const rot = (Math.random() - 0.5) * (isBacking ? 6 : 14);

        if (typeof clone.animate === "function") {
          const anim = clone.animate([
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 0 },
            { transform: `translate(${(vx * 0.3).toFixed(1)}px, ${(vy * 0.32).toFixed(1)}px) rotate(${(rot * 0.3).toFixed(1)}deg)`, offset: 0.28 },
            { transform: `translate(${(vx * 0.9).toFixed(1)}px, ${(stageRect.height * 1.15).toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`, offset: 1 }
          ], { duration: 1050, easing: "cubic-bezier(0.32, 0.5, 0.62, 1)", fill: "forwards" });
          promises.push(anim.finished.catch(() => {}).then(() => clone.remove()));
        } else {
          clone.remove();
        }
      });
      slot.style.visibility = "hidden";
    });

    return Promise.race([
      Promise.all(promises),
      bWait(1300)
    ]).then(() => { $("#gb-fx-layer").innerHTML = ""; });
  };

  const bCollectNewBursts = () => {
    const keys = [];
    bState.enemies.forEach((en, i) => {
      if (en.hp <= 0) keys.push(`enemy-${i}`);
    });
    if (bState.player.hp <= 0) keys.push("player");
    return keys.filter((key) => !bState.bursted.has(key));
  };

  const bShowResult = () => {
    const titles = { player: "你赢了，对方退了一步", enemy: "你输了，立场彻底站不住脚", draw: "不分胜负，各退半步" };
    const effects = bState.winner === "player" ? "后果：声望 +3，好感 +2" : bState.winner === "enemy" ? "后果：声望 -5，好感 -3" : "没有数值变化";
    bAddLog(`— 对决结束 · ${titles[bState.winner] || ""} —`, "log-gold");
    bAddLog(`结束原因：${bState.endReason}`, "log-ink");
    bAddLog(effects, "log-gold");
    bRenderLogs();
    bRenderHeaderAndTell();
    $("#gb-result-text").textContent = `${titles[bState.winner] || ""}\n\n结束原因：${bState.endReason}\n${effects}`;
    bResultBackdrop.hidden = false;
  };

  const bPlayTurn = async (actionId) => {
    if (bState.busy || bState.finished) return;
    const p = bState.player;
    const allowed = p.broken ? ["block", "force"] : ["attack", "block", "ult"];
    if (!allowed.includes(actionId)) return;

    if (actionId === "ult" && !p.broken && !(p.momentum + 0.001 >= 3)) {
      bAddLog("气势还没攒满，现在翻不了脸——先稳住或抓机会攒气势。", "log-red");
      bRenderLogs();
      return;
    }

    bState.busy = true;
    bRenderChoices(true);
    const gen = bState.generation;
    bResolveRound(actionId);
    const newBursts = bCollectNewBursts();
    const burstPromise = newBursts.length ? bLaunchBursts(newBursts) : Promise.resolve();
    bRenderAll();

    if (bState.finished) {
      bChoiceZone.innerHTML = "";
      await burstPromise;
      if (gen !== bState.generation) return;
      bState.busy = false;
      bShowResult();
    } else {
      await bWait(600);
      if (gen !== bState.generation || bState.finished) return;
      bPrepareRound();
      bState.busy = false;
      bRenderAll();
      bRenderChoices(false);
    }
  };

  const bReset = (mode = bState.mode) => {
    bState.generation += 1;
    bState.mode = mode;
    bState.player = bMakeSide("林晓", "学习委员");
    bState.enemies = mode === "multi"
      ? [bMakeSide("赵明", "纪律委员"), bMakeSide("陈浩", "平民")]
      : [bMakeSide("赵明", "纪律委员")];
    bState.round = 1;
    bState.playerChoices = [];
    bState.logs = [];
    bState.busy = false;
    bState.finished = false;
    bState.winner = "";
    bState.endReason = "";
    bState.bursted = new Set();
    $("#gb-fx-layer").innerHTML = "";
    bResultBackdrop.hidden = true;

    $$(".battle-mode-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.battleMode === mode));

    bAddLog("你们四目相对，谁也不肯先退。", "log-gold");
    bAddLog("规则：普攻顶回去，格挡稳住攒气势，气势满了才能放大招；没有倒计时，看清楚再出招");
    bAddLog("立场归零或打满 10 回合结束。气势归零会破防，下回合只能稳住 / 硬顶自救");
    if (bIsMulti()) bAddLog(`  · 你一个人对 ${bState.enemies.length} 个人：每回合他们各自出招，你的普攻/大招会同时算到所有人身上`);
    bPrepareRound();
    bRenderAll();
    bRenderChoices(false);
  };

  bChoiceZone.addEventListener("click", (event) => {
    const button = event.target.closest(".gb-choice-btn");
    if (!button) return;
    bPlayTurn(button.dataset.action);
  });

  $("#battle-reset").addEventListener("click", () => bReset());
  $("#gb-result-close").addEventListener("click", () => bReset());

  $$(".battle-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => bReset(btn.dataset.battleMode));
  });

  bReset("single");
})();
