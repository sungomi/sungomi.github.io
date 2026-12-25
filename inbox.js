// 홈페이지에서 받는 글: 테스트 신청(testers)과 오류 신고(reports). 홈페이지 전용 Firebase 프로젝트에 저장합니다.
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

  const KINDS = {
    testers: {
      html: `
        <h3>먼저 써 보기</h3>
        <p>안드로이드 테스터를 찾고 있습니다. Play 스토어에서 쓰는 구글 계정 이메일을 남기면 준비되는 대로 초대합니다. 아이폰과 아이패드는 지원하지 않습니다.</p>
        <div class="ask row">
          <input type="email" name="email" required maxlength="100" autocomplete="email" placeholder="이메일" aria-label="구글 계정 이메일" />
          <button class="btn" type="submit">신청하기</button>
        </div>
        <p class="small">이메일은 테스트 초대와 안내에만 쓰고, 테스트가 끝나면 삭제합니다. 신청하면 이에 동의하는 것으로 봅니다.</p>`,
      done: "신청했습니다. 준비되면 메일로 초대하겠습니다.",
      values: (el) => ({ email: el.email.value.trim().toLowerCase() }),
    },
    reports: {
      html: `
        <h3>오류 신고</h3>
        <p>어디서 무엇을 하다가 문제가 생겼는지 적어 주세요.</p>
        <div class="ask">
          <textarea name="text" required maxlength="1000" rows="4" placeholder="예: 새빛관 옥상에서 뛰어내렸더니 바닥 아래로 떨어졌어요" aria-label="오류 내용"></textarea>
          <div class="row">
            <input type="text" name="contact" maxlength="100" placeholder="답장받을 연락처 (선택)" aria-label="답장받을 연락처 (선택)" />
            <button class="btn" type="submit">보내기</button>
          </div>
        </div>
        <p class="small">원인을 찾기 위해 브라우저와 화면 크기 정보를 함께 보냅니다. 연락처는 답장에만 쓰고, 처리가 끝나면 삭제합니다.</p>`,
      done: "보냈습니다. 알려 주셔서 고맙습니다.",
      values: (el) => ({
        text: el.text.value.trim(),
        contact: el.contact.value.trim(),
        device: `${innerWidth}x${innerHeight} ${navigator.userAgent}`.slice(0, 300),
      }),
    },
  };

  window.Inbox = {
    html: (kind) => (KINDS[kind] ? `<form class="inbox" id="inbox">${KINDS[kind].html}<p class="result" role="status"></p></form>` : ""),
    bind(form, kind, app) {
      const { values, done } = KINDS[kind];
      const result = form.querySelector(".result");
      const button = form.querySelector("button");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const data = values(form.elements);
        if (data.text === "") {
          result.textContent = "내용을 적어 주세요.";
          return;
        }
        button.disabled = true;
        result.textContent = "보내는 중…";
        try {
          await save(kind, { app, ...data });
          form.querySelector(".ask").hidden = true;
          result.textContent = done;
        } catch {
          result.textContent = "보내지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
          button.disabled = false;
        }
      });
    },
  };
})();
