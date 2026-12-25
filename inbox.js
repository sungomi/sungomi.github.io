// 홈페이지에서 받는 글: 테스트 신청(testers), 오류 신고(reports), 문의·삭제 요청(asks). 홈페이지 전용 Firebase 프로젝트에 저장합니다.
// 아래 값은 비밀번호가 아니라 공개되는 식별자입니다. Firestore 규칙이 추가만 허용하고 읽기를 막습니다.
// 보기: Firebase 콘솔 → Firestore Database → 데이터
(() => {
  const PROJECT = "sungomi-home";
  const KEY = "AIzaSyBCqnb5i7xg4ZcyJqbKVOBPXn1ejmY3Eaw";
  const ROOT = `projects/${PROJECT}/databases/(default)/documents`;

  async function save(collection, values) {
    const fields = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { stringValue: v }]));
    const res = await fetch(`https://firestore.googleapis.com/v1/${ROOT}:commit?key=${KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        writes: [{
          update: { name: `${ROOT}/${collection}/${crypto.randomUUID()}`, fields },
          updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }],
          currentDocument: { exists: false },
        }],
      }),
    });
    if (!res.ok) throw new Error(`저장 실패 ${res.status}`);
  }

  const count = (s) => [...s].length;

  const KINDS = {
    testers: {
      title: "테스트 신청",
      html: `
        <p>안드로이드 테스터를 찾고 있습니다. Play 스토어에서 쓰는 구글 계정 이메일을 남기면 준비되는 대로 초대합니다. 아이폰과 아이패드는 지원하지 않습니다.</p>
        <label class="field">이메일
          <input type="email" name="email" required autocomplete="email" placeholder="name@gmail.com" />
        </label>
        <div class="terms">
          <strong>개인정보 수집·이용 안내</strong>
          <ul>
            <li>수집 항목: 이메일 주소</li>
            <li>이용 목적: 앱 테스트 초대와 안내</li>
            <li>보관 기간: 테스트가 끝나면 삭제 (늦어도 신청 후 1년)</li>
          </ul>
          <p>동의하지 않을 수 있지만, 그러면 테스트를 신청할 수 없습니다. <a href="./privacy.html" target="_blank">개인정보 안내 자세히 보기</a></p>
        </div>
        <label class="agree"><input type="checkbox" name="agree" required /> <span>개인정보 수집·이용에 동의합니다. (필수)</span></label>`,
      field: "email",
      max: 40,
      send: "신청하기",
      done: "신청했습니다. 준비되면 메일로 초대하겠습니다.",
      values: (v) => ({ email: v.toLowerCase() }),
    },
    reports: {
      title: "버그 신고",
      html: `
        <p>어디서 무엇이 이상했는지 짧게 적어 주세요.</p>
        <label class="field">내용
          <textarea name="text" required rows="2" placeholder="예: 새빛관 옥상에서 바닥으로 빠져요"></textarea>
        </label>
        <p class="small">원인을 찾기 위해 브라우저 종류와 화면 크기를 함께 보냅니다. 비밀번호나 전화번호 같은 개인정보는 적지 마세요. <a href="./privacy.html" target="_blank">개인정보 안내 자세히 보기</a></p>`,
      field: "text",
      max: 50,
      send: "신고 보내기",
      done: "보냈습니다. 알려 주셔서 고맙습니다.",
      // contact는 Firestore 규칙에 있는 항목이라 빈 값으로 보냅니다
      values: (v) => ({ text: v, contact: "", device: `${innerWidth}x${innerHeight} ${navigator.userAgent}`.slice(0, 300) }),
    },
    asks: {
      title: "문의·삭제 요청",
      html: `
        <p>신청 취소, 이메일이나 게임 기록 삭제, 개인정보 문의를 보내 주세요.</p>
        <label class="field">내용
          <textarea name="text" required rows="3" placeholder="예: TabFlow 테스트 신청을 취소하고 이메일을 지워 주세요"></textarea>
        </label>
        <label class="field">답장받을 이메일
          <input type="email" name="email" required autocomplete="email" placeholder="name@gmail.com" />
        </label>
        <div class="terms">
          <strong>개인정보 수집·이용 안내</strong>
          <ul>
            <li>수집 항목: 이메일 주소, 문의 내용</li>
            <li>이용 목적: 요청 처리와 답장</li>
            <li>보관 기간: 처리가 끝나면 삭제 (늦어도 1년)</li>
          </ul>
          <p>동의하지 않을 수 있지만, 그러면 문의를 보낼 수 없습니다.</p>
        </div>
        <label class="agree"><input type="checkbox" name="agree" required /> <span>개인정보 수집·이용에 동의합니다. (필수)</span></label>`,
      field: "text",
      max: 100,
      send: "보내기",
      done: "보냈습니다. 확인하고 메일로 답장하겠습니다.",
      values: (v, form) => ({ text: v, email: form.elements.email.value.trim().toLowerCase() }),
    },
  };

  const dialog = document.getElementById("inbox");
  const body = document.getElementById("inboxBody");

  function open(kind, app, appTitle) {
    const k = KINDS[kind];
    body.innerHTML = `
      <form novalidate>
        <h2 id="inboxTitle">${k.title}</h2>
        <p class="which"></p>
        ${k.html}
        <button class="btn" type="submit">${k.send}</button>
        <p class="result" role="status"></p>
      </form>`;
    const form = body.querySelector("form");
    form.querySelector(".which").textContent = appTitle;
    const input = form.elements[k.field];
    const agree = form.elements.agree;
    const button = form.querySelector("button");
    const result = form.querySelector(".result");
    input.insertAdjacentHTML("afterend", `<span class="count"></span>`);
    const counter = form.querySelector(".count");

    // 붙여 넣은 이메일이 조용히 잘려 다른 주소가 되지 않도록, 입력을 자르지 않고 넘친 것을 알려 줍니다.
    const update = () => {
      const n = count(input.value.trim());
      counter.textContent = `${n} / ${k.max}자`;
      counter.classList.toggle("over", n > k.max);
      result.textContent = "";
    };
    input.addEventListener("input", update);
    update();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const value = input.value.trim();
      const mail = form.elements.email;
      const mailValue = mail ? mail.value.trim() : "";
      const problem = !value
        ? [input, kind === "testers" ? "이메일을 적어 주세요." : "내용을 적어 주세요."]
        : count(value) > k.max
          ? [input, `${k.max}자까지만 보낼 수 있습니다.`]
          : mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mailValue)
            ? [mail, "이메일 주소를 다시 확인해 주세요."]
            : count(mailValue) > 40
              ? [mail, "이메일은 40자까지만 보낼 수 있습니다."]
              : agree && !agree.checked
                ? [agree, "개인정보 수집·이용에 동의해야 보낼 수 있습니다."]
                : null;
      if (problem) {
        result.textContent = problem[1];
        problem[0].focus();
        return;
      }
      button.disabled = true;
      result.textContent = "보내는 중…";
      try {
        await save(kind, { app, ...k.values(value, form) });
        form.classList.add("sent");
        result.textContent = k.done;
      } catch {
        result.textContent = "보내지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
        button.disabled = false;
      }
    });
    dialog.showModal();
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-inbox]");
    if (b) open(b.dataset.inbox, b.dataset.app, b.dataset.title);
  });
  document.getElementById("inboxClose").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { body.innerHTML = ""; });
})();
