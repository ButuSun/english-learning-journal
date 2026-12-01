(() => {
  'use strict';
  const root = document.getElementById('dailyBulletin');
  const grid = document.getElementById('bulletinGrid');
  const dateNode = document.getElementById('bulletinDate');
  if (!root || !grid || !dateNode) return;

  let bulletin = null;
  const isChinese = () => document.documentElement.lang === 'zh-CN';
  const pick = value => typeof value === 'string' ? value : (value?.[isChinese() ? 'zh' : 'en'] || value?.zh || value?.en || '');
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined && value !== null) node.textContent = value;
    return node;
  };
  const slots = [
    ['morning', {zh:'早间',en:'Morning'}],
    ['noon', {zh:'午间',en:'Midday'}],
    ['evening', {zh:'晚间',en:'Evening'}]
  ];
  function formatDate(value) {
    if (!value) return '';
    const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value);
    if (!match) return value;
    return isChinese() ? Number(match[2]) + '月' + Number(match[3]) + '日' : new Date(value + 'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  }
  function line(card, label, value, className) {
    const wrap = make('div','bulletin-line');
    wrap.append(make('span','bulletin-line-label',label),make('span',className,value));
    card.append(wrap);
  }
  function renderCard(key, session, slotLabel) {
    const card = make('article','bulletin-card');
    const head = make('div','bulletin-card-head');
    head.append(make('span','bulletin-slot',pick(session?.title) || pick(slotLabel)));
    if (session?.focus) head.append(make('span','bulletin-focus',pick(session.focus)));
    card.append(head);
    if (!session) {
      card.append(make('p','bulletin-pending',isChinese() ? '本时段内容尚未推送。' : 'This review has not been posted yet.'));
      return card;
    }
    if (session.headline) card.append(make('h3','',pick(session.headline)));
    if (session.wrong) line(card,isChinese()?'你的原表达':'Your version',session.wrong,'bulletin-wrong');
    if (session.correct) line(card,isChinese()?'正确表达':'Correction',session.correct,'bulletin-correct');
    if (session.explanation) card.append(make('p','bulletin-explanation',pick(session.explanation)));
    if (session.question) {
      const details = make('details','bulletin-practice');
      details.append(make('summary','',isChinese()?'试着默写，再查看答案':'Try it, then reveal the answer'));
      details.append(make('p','',pick(session.question)));
      if (session.answer) details.append(make('p','bulletin-answer',(isChinese()?'参考答案：':'Answer: ') + session.answer));
      card.append(details);
    }
    if (session.sourceDate) card.append(make('div','bulletin-source',(isChinese()?'来源练习：':'Source practice: ') + formatDate(session.sourceDate)));
    return card;
  }
  function render() {
    const lang = isChinese();
    root.setAttribute('aria-label',lang?'每日错题公告栏':'Daily writing error bulletin');
    dateNode.textContent = bulletin?.date ? (lang?'日期：':'Date: ') + formatDate(bulletin.date) : '';
    grid.replaceChildren(...slots.map(([key,label]) => renderCard(key,bulletin?.sessions?.[key],label)));
  }
  async function load() {
    try {
      const response = await fetch('bulletin.json?v=' + Date.now(),{cache:'no-store'});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      bulletin = await response.json();
      render();
    } catch (error) {
      grid.replaceChildren(make('p','bulletin-pending',isChinese()?'暂时无法加载错题公告，请稍后刷新。':'The error bulletin is temporarily unavailable. Please refresh later.'));
    }
  }
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  load();
  window.setInterval(() => { if (!document.hidden) load(); }, 5 * 60 * 1000);
})();
