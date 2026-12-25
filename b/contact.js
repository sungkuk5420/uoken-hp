import { contactTopics, facility, shops } from '../data.js';
import { esc, param } from '../shared.js';
import { mountChrome, placeShort, telHref } from './site.js';

mountChrome();
const stage = document.getElementById('stage');
const telLink = (t) => `<a href="${telHref(t)}">${esc(t)}</a>`;
const mailLink = `<a href="mailto:${esc(facility.email)}">${esc(facility.email)}</a>`;
document.getElementById('direct').innerHTML = `
  <h2 class="h3">お電話・メール</h2>
  <p class="tel-big">${telLink(facility.tel)}<small>受付 ${esc(facility.telHours)}</small></p>
  <p class="direct-mail">${mailLink}</p>`;
document.getElementById('tels').innerHTML = shops.map((s) => `
  <li><p class="nm"><a href="shop.html?id=${encodeURIComponent(s.id)}">${esc(s.name)}</a><small>${esc(placeShort(s))}${s.paused ? '・休業中' : ''}</small></p>
  <p class="no">${s.tel ? telLink(s.tel) : '<span class="sub small">電話番号は確認中です</span>'}</p></li>`).join('');
document.getElementById('op').innerHTML = [
  ['施設名', esc(facility.name)],
  ['運営', esc(facility.operator.name).replace(/^[\w-]+/, '<span style="white-space:nowrap">$&</span>')],
  ['代表者', esc(facility.operator.rep)],
  ['所在地', `〒${esc(facility.zip)}<br>${esc(facility.address)}`],
  ['電話', `${telLink(facility.tel)}<br><span class="sub small">受付 ${esc(facility.telHours)}</span>`],
  ['メール', mailLink],
].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
const values = { topic: contactTopics.includes(param('topic')) ? param('topic') : '', name: '', email: '', tel: '', body: '' };
let tried = false;

const LABEL = { topic: 'お問い合わせの種類', name: 'お名前', email: 'メールアドレス', tel: '電話番号', body: 'お問い合わせ内容' };

function check(v) {
  const e = {};
  if (!v.topic) e.topic = 'お問い合わせの種類を選んでください。';
  if (!v.name.trim()) e.name = 'お名前を入力してください。';
  if (!v.email.trim()) e.email = 'メールアドレスを入力してください。';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'メールアドレスの形式で入力してください(例 name@example.jp)。';
  if (v.tel.trim() && !/^[0-9０-９+＋\-－ー−()（）\s]{9,20}$/.test(v.tel.trim())) e.tel = '電話番号は数字とハイフンで入力してください。';
  if (!v.body.trim()) e.body = 'お問い合わせ内容を入力してください。';
  return e;
}

function setStep(s) {
  document.querySelectorAll('#bar li').forEach((li) => {
    if (li.dataset.s === s) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
}

// 단계가 바뀌면 새 화면의 제목으로 포커스를 옮겨 화면 읽기 프로그램에도 바뀐 것을 알린다
function focusHead() {
  const h = stage.querySelector('h3');
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
  document.getElementById('bar').scrollIntoView({ block: 'start' });
}

function showInput() {
  setStep('input');
  stage.innerHTML = `
  <h3 class="vh">入力</h3>
  <form class="form" novalidate>
    <fieldset class="field">
      <legend>${LABEL.topic}<span class="req">必須</span></legend>
      <div class="topics">${contactTopics.map((t) => `<label><input type="radio" name="topic" value="${esc(t)}"${t === values.topic ? ' checked' : ''} aria-describedby="err-topic"><span>${esc(t)}</span></label>`).join('')}</div>
      <p class="err" id="err-topic"></p>
    </fieldset>
    <div class="field"><label for="f-name">${LABEL.name}<span class="req">必須</span></label>
      <input class="input" id="f-name" name="name" autocomplete="name" value="${esc(values.name)}" aria-describedby="err-name"><p class="err" id="err-name"></p></div>
    <div class="field"><label for="f-email">${LABEL.email}<span class="req">必須</span></label>
      <input class="input" id="f-email" name="email" type="email" inputmode="email" autocomplete="email" value="${esc(values.email)}" aria-describedby="err-email"><p class="err" id="err-email"></p></div>
    <div class="field"><label for="f-tel">${LABEL.tel}<span class="opt">任意</span></label>
      <input class="input" id="f-tel" name="tel" type="tel" inputmode="tel" autocomplete="tel" value="${esc(values.tel)}" aria-describedby="err-tel"><p class="err" id="err-tel"></p></div>
    <div class="field"><label for="f-body">${LABEL.body}<span class="req">必須</span></label>
      <textarea class="input" id="f-body" name="body" aria-describedby="err-body">${esc(values.body)}</textarea><p class="err" id="err-body"></p></div>
    <p class="form-note">このページはデザイン案です。入力した内容は送信されません。</p>
    <div class="form-actions"><button class="btn" type="submit">入力内容を確認する</button></div>
  </form>`;
  const form = stage.querySelector('form');
  const read = () => {
    const fd = new FormData(form);
    Object.keys(values).forEach((k) => { values[k] = String(fd.get(k) ?? ''); });
  };
  const paint = (errs) => {
    Object.keys(LABEL).forEach((k) => {
      document.getElementById(`err-${k}`).textContent = errs[k] ?? '';
      form.querySelectorAll(`[name="${k}"]`).forEach((el) => {
        if (errs[k]) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      });
    });
  };
  // 한 번 보내기를 누른 뒤에는 고칠 때마다 오류를 다시 본다
  form.addEventListener('input', () => { if (tried) { read(); paint(check(values)); } });
  form.addEventListener('change', () => { if (tried) { read(); paint(check(values)); } });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    tried = true;
    read();
    const errs = check(values);
    paint(errs);
    const first = Object.keys(LABEL).find((k) => errs[k]);
    if (first) { form.querySelector(`[name="${first}"]`).focus(); return; }
    showConfirm();
  });
}

function showConfirm() {
  setStep('confirm');
  stage.innerHTML = `
  <h3 class="h3" style="margin-bottom:24px">入力内容をご確認ください</h3>
  <dl class="confirm-list">${Object.keys(LABEL).map((k) => `<div><dt>${LABEL[k]}</dt><dd>${values[k].trim() ? esc(values[k].trim()) : '<span class="sub">(未入力)</span>'}</dd></div>`).join('')}</dl>
  <div class="form-actions" style="margin-top:32px">
    <button class="btn" type="button" id="send">この内容で送信する</button>
    <button class="btn ghost" type="button" id="back">入力に戻って直す</button>
  </div>`;
  stage.querySelector('#send').addEventListener('click', showDone);
  stage.querySelector('#back').addEventListener('click', () => { showInput(); focusHead(); stage.querySelector('input:checked, input')?.focus(); });
  focusHead();
}

function showDone() {
  setStep('done');
  stage.innerHTML = `
  <div class="done">
    <h3 class="h3">入力の流れは、ここまでです</h3>
    <p class="demo">このページはデザイン案のため、入力した内容は送信されていません。お問い合わせは、お電話かメールでお願いします。</p>
    <p><a class="go" href="index.html">トップページへ</a></p>
  </div>`;
  focusHead();
}

showInput();
