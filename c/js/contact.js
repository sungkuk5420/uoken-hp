import { contactTopics, facility } from '../../data.js';
import { esc, param } from '../../shared.js';
import { $, chrome, keepHtml } from './ui.js';

chrome();

const telHref = `tel:${facility.tel.replaceAll('-', '')}`;
$('#direct').innerHTML = `<div><dt>電話</dt><dd><a class="tel-big num" href="${esc(telHref)}">${esc(facility.tel)}</a><small>受付 ${esc(facility.telHours)}</small></dd></div>
  <div><dt>メール</dt><dd><a href="mailto:${esc(facility.email)}">${esc(facility.email)}</a></dd></div>`;
$('#operator').innerHTML = `<div><dt>運営</dt><dd>${keepHtml(facility.operator.name)}</dd></div>
  <div><dt>代表者</dt><dd>${esc(facility.operator.rep)}</dd></div>`;

const form = $('#cf');
const pre = contactTopics.includes(param('topic')) ? param('topic') : '';
$('#topic').innerHTML = '<option value="">選択してください</option>' + contactTopics.map((t) => `<option${t === pre ? ' selected' : ''}>${esc(t)}</option>`).join('');

const FIELDS = [
  { id: 'topic', label: 'お問い合わせの種類', check: (v) => (v ? '' : 'お問い合わせの種類を選んでください。') },
  { id: 'name', label: 'お名前', check: (v) => (v ? '' : 'お名前を入力してください。') },
  { id: 'email', label: 'メールアドレス', check: (v) => (!v ? 'メールアドレスを入力してください。' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'メールアドレスの形式が正しくありません。例: name@example.jp') },
  { id: 'tel', label: '電話番号', check: (v) => (!v || /^[0-9０-９+＋\-－ー−()（）\s]{9,20}$/.test(v) ? '' : '電話番号は数字とハイフンで入力してください。') },
  { id: 'body', label: 'お問い合わせ内容', check: (v) => (v ? '' : 'お問い合わせ内容を入力してください。') },
];
const val = (id) => $(`#${id}`).value.trim();

// 오류는 칸 바로 아래 글로 보이고, 화면 읽기 프로그램에도 그 칸의 설명으로 읽힌다
function mark(f) {
  const el = $(`#${f.id}`);
  const err = $(`#${f.id}-err`);
  const msg = f.check(val(f.id));
  err.textContent = msg;
  err.hidden = !msg;
  const hint = f.id === 'tel' ? 'tel-hint' : '';
  if (msg) {
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', [`${f.id}-err`, hint].filter(Boolean).join(' '));
  } else {
    el.removeAttribute('aria-invalid');
    if (hint) el.setAttribute('aria-describedby', hint); else el.removeAttribute('aria-describedby');
  }
  return !msg;
}

let tried = false;
form.addEventListener('input', (e) => { if (!tried) return; const f = FIELDS.find((x) => x.id === e.target.id); if (f) mark(f); });
// 틀린 칸을 다 고치면 위의 오류 요약도 지운다
form.addEventListener('input', () => { if (!form.querySelector('[aria-invalid="true"]')) $('#err-sum').hidden = true; });
form.addEventListener('change', (e) => { if (!tried) return; const f = FIELDS.find((x) => x.id === e.target.id); if (f) mark(f); });

function step(i) {
  [...$('#stepper').children].forEach((li, j) => { if (i === j) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  tried = true;
  const bad = FIELDS.filter((f) => !mark(f));
  const sum = $('#err-sum');
  if (bad.length) {
    sum.innerHTML = `<b>${bad.length}件の入力内容を確認してください。</b><br>${bad.map((f) => `<a href="#${f.id}">${esc(f.label)}</a>`).join('、')}`;
    sum.hidden = false;
    $(`#${bad[0].id}`).focus();
    return;
  }
  sum.hidden = true;
  $('#confirm-dl').innerHTML = FIELDS.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(val(f.id) || '(未入力)')}</dd></div>`).join('');
  form.hidden = true;
  $('#confirm').hidden = false;
  step(1);
  $('#confirm-h').focus();
  scrollTo(0, 0);
});
$('#err-sum').addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  $(a.getAttribute('href')).focus();
});

$('#edit').addEventListener('click', () => {
  $('#confirm').hidden = true;
  form.hidden = false;
  step(0);
  $('#topic').focus();
});
// 실제로는 보내지 않는다. 완료 화면에 그 사실을 적는다
$('#send').addEventListener('click', () => {
  $('#confirm').hidden = true;
  $('#done').hidden = false;
  step(2);
  $('#done-h').focus();
  scrollTo(0, 0);
});
