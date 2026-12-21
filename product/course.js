(() => {
  'use strict'
  const $ = selector => document.querySelector(selector)
  const list = selector => [...document.querySelectorAll(selector)]
  const lessons = list('article')
  const links = list('nav a')
  const notebook = $('dialog')
  const draft = $('#draft')
  const titleOf = i => lessons[i].querySelector('h2').textContent
  const pad = n => String(n).padStart(2, '0')
  const units = [
    {
      time: 15,
      question: '小林说「做出来肯定用」。下一条最值得收集的证据是什么？',
      answers: ['请他给这个想法打个分', '看他上一次如何处理客户临时换片', '统计多少竞品有批量导出按钮'],
      reasons: ['打分仍然是态度。试着找能还原阻碍和代价的行为。', '一次真实的改片能暴露触发点、替代办法和损失。再找其他摄影师核对，看看这种情境多常见。', '竞品能启发方案，但说不清小林为什么慢，先回到他的工作现场。'],
      correct: 1,
      task: '写下你最近收到的一条请求。谁在什么情况下，想取得什么进展？你还需要亲眼看一次什么行为？',
      example: '客户临时换片后，小林想在下班前交付最终版本。我会看他如何从聊天记录找出最新清单，确认问题发生在哪一步。'
    },
    {
      time: 20,
      question: '20 位摄影师每人每月交 6 单，每单能省 30 分钟。只有 5 人持续使用，每月实际共省多少人工？',
      answers: ['60 小时', '2.5 小时', '15 小时'],
      reasons: ['这是所有 20 人都采用的上限。按真正使用的人数重算。', '你算了一人一单的总和。每人一个月有 6 单。', '5 × 6 × 30 ÷ 60 = 15 小时。区分可触达人数与采用人数，才不会高估机会。'],
      correct: 2,
      task: '你的用户目前靠什么凑合？给出每月收益的上下界，注明采用人数、频率和替代成本。',
      example: '20 位摄影师中若有 5 至 10 人采用，每人每月 6 单，每单省 20 至 30 分钟，合计约 10 至 30 小时。要核实导入旧表格要多长时间。'
    },
    {
      time: 20,
      question: '你打算按编号匹配照片，但还不知道同一批次的编号是否唯一。哪一步最能降低这项风险？',
      answers: ['拿脱敏旧清单与文件目录试配，记录重名和缺失', '先画完所有页面，请摄影师选配色', '找更多人确认他们想要自动化'],
      reasons: ['用旧材料就能验证关键依赖。如果重名普遍存在，应加入批次识别或人工确认。', '配色测试接触不到匹配所依赖的数据。', '采用意愿和技术可行性需要不同的证据。要查的是同一批次能否唯一定位照片。'],
      correct: 0,
      task: '比较一个不写代码的方案和一个产品方案。写下你暂缓的功能，以及一个会让你改变选择的观察。',
      example: '先让客户直接回传清单，暂缓自动发送。若三次试交付仍在重名处理上各花 15 分钟以上，再做冲突提示原型。这是试验条件，结果尚未知。'
    },
    {
      time: 25,
      question: '试用者必须听到你提醒「先点落日」才完成任务。应该如何记录？',
      answers: ['完成，说明界面没问题', '提示后完成，记录卡点，改版后请新人再试', '直接判断这个产品没有价值'],
      reasons: ['提示替用户做了一次判断。隐藏这一步会高估独立完成率。', '先记录发生了什么，再修正最可能造成误解的反馈。用新试用者降低学习效应。', '卡在某个交互上说明有可用性问题，价值还要看用户是否愿意改变工作方式。'],
      correct: 1,
      task: '用一句不包含按钮名的话布置任务。分别写下你如何检查价值、可用性和可行性。',
      example: '“请准备好客户最后选中的两张照片，到你认为可以交付时停下。”看摄影师是否愿意用下一单试、能否无提示识别重名，再用历史清单回放异常。'
    },
    {
      time: 20,
      question: '首批 20 位摄影师里，12 位当月有第二单，其中 9 位再次使用。按「有机会复用的人」计算，复用率是多少？',
      answers: ['45%', '60%', '75%'],
      reasons: ['9/20 是首批用户中的复用占比。题目限定了有第二单的人。', '12/20 表示本月有第二单的人占多少。再看其中有几位回来。', '9/12 = 75%。还要追问另 3 人为何回到旧办法。小样本只能提示方向，不能证明市场已经成立。'],
      correct: 2,
      task: '为自己的产品写发布决定。列出首批用户、核心结果、底线和停止条件，再定一个检查复用与收入的时间。',
      example: '仅向已同意试点的 5 位摄影师开放人工确认。两周后检查节省时间和重复使用，有误发就暂停并回查。再按实际付费与支持成本判断是否扩大。'
    }
  ]

  // Keep learner data separate from the public course and from the homepage.
  const storageKey = 'lipp.product-course.v1'
  const empty = () => ({notes: units.map(() => ''), quiz: units.map(() => null), done: units.map(() => false), current: 0, lab: {}})
  let state = empty()
  let persistent = true
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved && ['notes','quiz','done'].every(k => Array.isArray(saved[k]) && saved[k].length === units.length)) {
      state.notes = saved.notes.map(s => typeof s === 'string' ? s.slice(0,6000) : '')
      state.quiz = saved.quiz.map((n,i) => Number.isInteger(n) && units[i].answers[n] ? n : null)
      state.done = saved.done.map(Boolean)
      if (Number.isInteger(saved.current) && lessons[saved.current]) state.current = saved.current
      if (saved.lab && typeof saved.lab === 'object') state.lab = saved.lab
    }
  } catch { persistent = false }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)) }
    catch { persistent = false }
    if (!persistent) $('#store').textContent = '存储不可用，请及时导出'
  }
  function paintProgress() {
    const count = state.done.filter(Boolean).length
    $('#meter').textContent = count + ' / 5 章'
    const bars = list('.track i')
    links.forEach((link,i) => {
      bars[i].classList.toggle('done',state.done[i])
      link.classList.toggle('done',state.done[i])
      link.setAttribute('aria-label','第' + (i+1) + '章 ' + titleOf(i) + (state.done[i] ? '，已完成' : ''))
    })
    const started = count || state.current || state.notes.some(Boolean) || state.quiz.some(n => n !== null) || Object.keys(state.lab).length
    $('#start span').textContent = count === units.length ? '复习课程' : started ? '继续学习' : '开始第一章'
    $('#start').href = links[state.current].hash
  }
  function select(group, index) {
    list(group+' button').forEach((button,i) => button.setAttribute('aria-pressed',String(i === index)))
  }
  function feedback() {
    const i = state.current, picked = state.quiz[i], box = $('#explain')
    select('#answers',picked)
    box.hidden = picked === null
    if (box.hidden) return
    const pass = units[i].correct === picked
    box.dataset.pass = String(pass)
    box.textContent = (pass ? '判断正确。' : '再想一步。') + units[i].reasons[picked]
  }
  lessons.forEach((article,i) => {
    const label = document.createElement('div')
    label.className = 'chapter-meta'
    label.textContent = 'CHAPTER ' + pad(i+1) + '  /  ' + units[i].time + ' MIN'
    article.querySelector('.theory').prepend(label)
  })
  function render(i,scroll) {
    state.current = i
    lessons.forEach((article,j) => {
      article.hidden = i !== j
      if (i === j) links[j].setAttribute('aria-current','step')
      else links[j].removeAttribute('aria-current')
    })
    $('#study').style.setProperty('--accent',getComputedStyle(links[i]).getPropertyValue('--accent'))
    const unit = units[i]
    $('#question').textContent = unit.question
    $('#answers').replaceChildren(...unit.answers.map((text,j) => {
      const option = document.createElement('button')
      option.textContent = text
      option.onclick = () => {
        state.quiz[i] = j
        feedback()
        $('#status').textContent = ''
        save()
        paintProgress()
      }
      return option
    }))
    feedback()
    $('#task').textContent = unit.task
    $('#example').textContent = unit.example
    $('.note details').open = false
    draft.value = state.notes[i]
    if (persistent) $('#store').textContent = draft.value ? '已保存到本机浏览器' : '笔记只保存在本机浏览器'
    $('#practice').hidden = $('.chapter-actions').hidden = false
    $('#back').style.visibility = i ? 'visible' : 'hidden'
    $('#finish span').textContent = i === 4 ? '完成并查看笔记' : '完成并进入下一章'
    $('#status').textContent = ''
    paintProgress()
    save()
    if (scroll) {
      lessons[i].querySelector('h2').focus({preventScroll:true})
      $('#study').scrollIntoView()
    }
  }
  function go(i) {
    if (location.hash !== links[i].hash) history.pushState(null,'',links[i].hash)
    render(i,true)
  }
  links.concat($('#start')).forEach(link => {
    link.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      go(links.findIndex(item => item.hash === link.hash))
    }
  })
  function route() {
    const i = links.findIndex(link => link.hash === location.hash)
    render(i === -1 ? state.current : i,i !== -1)
    if (i === -1) window.scrollTo(0,0)
  }
  window.addEventListener('hashchange',route)
  $('#top').onclick = event => {
    event.preventDefault()
    history.pushState(null,'',location.pathname + location.search)
    window.scrollTo(0,0)
    $('#start').focus({preventScroll:true})
  }
  draft.oninput = () => {
    state.notes[state.current] = draft.value
    save()
    if (persistent) $('#store').textContent = '已保存到本机浏览器'
    paintProgress()
  }
  $('#back').onclick = () => go(state.current-1)
  $('#finish').onclick = () => {
    const i = state.current
    if (state.quiz[i] !== units[i].correct) {
      $('#status').textContent = '答对本章自测即可标记完成。也可通过目录自由阅读。'
      $('#answers button').focus()
      $('#practice').scrollIntoView({block:'center'})
      $('#explain').hidden = false
      $('#explain').textContent = $('#status').textContent + (state.quiz[i] === null ? '' : ' ' + units[i].reasons[state.quiz[i]])
      $('#explain').dataset.pass = 'false'
      return
    }
    state.done[i] = true
    save()
    paintProgress()
    if (i < 4) go(i+1)
    else openNotes()
  }

  const conversations = [
    ['“当然会！这个听上去很方便。”','这是对设想的好感。你还不知道他现在怎样操作，也没有看到切换工具的成本。'],
    ['“上周五交了 300 张样片。导出跑了 8 分钟，我刚好去吃饭。后来按客户发的截图逐个找编号，光核对就花了 45 分钟。”','现在可以区分等待和人工投入了。试着请他展示一次找不到编号时的处理过程。'],
    ['“几十块吧，要看能不能省事。工作室的工具一直是老板买的。”','你找到了另一位决策者。口头报价还没有发生交易，可以追问上一次是谁为什么工具付了钱。']
  ]
  const experiments = [
    ['验证人员因素','让一位熟练者示范，再让新人独立处理另一份清单。若两人都卡在重名上，培训可能解决不了主要阻碍。'],
    ['验证流程因素','让客户用现有表格回传编号，比较抄录用时和退回次数。若摄影师省时却让客户多做半小时，成本只是转移了。'],
    ['验证产品能力','先用历史清单试配。把冲突全部列出，请摄影师裁决。若编号无法定位原图，先解决识别问题，暂停自动化。']
  ]
  function bindExperiment(group,result,data,key) {
    const box = $(result)
    const apply = i => {
      select(group,i)
      const quote = document.createElement('b')
      const analysis = document.createElement('p')
      quote.textContent = data[i][0]
      analysis.textContent = data[i][1]
      box.replaceChildren(quote,analysis)
      box.hidden = false
    }
    list(group+' button').forEach((button,i) => {
      button.setAttribute('aria-pressed','false')
      button.onclick = () => { state.lab[key] = i; apply(i); save(); paintProgress() }
    })
    const i = state.lab[key]
    if (Number.isInteger(i) && data[i]) apply(i)
  }
  bindExperiment('#interview','#talk',conversations,'question')
  bindExperiment('#options','#trade',experiments,'experiment')

  const sliders = list('input[type=range]')
  const hours = () => sliders.reduce((n,s) => n * s.valueAsNumber,1)/60
  const decimal = n => Number(n.toFixed(2))
  function calculate() {
    sliders.forEach((s,i) => {
      $('output[for="'+s.id+'"]').textContent = s.value + [' 人',' 单',' 分钟'][i]
    })
    $('#hours').textContent = decimal(hours()) + ' 小时 / 月'
    $('#math').textContent = sliders.map(s => s.value).join(' × ') + ' ÷ 60'
    $('#quarter').textContent = decimal(hours()/4)
  }
  sliders.forEach(s => {
    if (Number.isFinite(state.lab[s.id])) s.value = state.lab[s.id]
    s.oninput = () => { state.lab[s.id] = s.valueAsNumber; calculate(); save(); paintProgress() }
  })
  calculate()

  let photo = null
  function choosePhoto(index) {
    photo = index
    select('.photos',index)
    $('#match').textContent = index === null ? '1 项重名' : '已选 2 张'
    $('#previewResult').textContent = ''
  }
  list('.photos button').forEach((button,i) => { button.onclick = () => choosePhoto(i) })
  $('#again').onclick = () => choosePhoto(null)
  $('#preview').onclick = () => {
    $('#previewResult').textContent = photo === null ? '编号 042 有两个版本，请先确认一张。'
      : photo === 0 ? '你选了月夜，和客户要求的落日不符。请重新核对。'
      : '草稿已生成，含 017 和 042 落日。尚未发送，客户还看不到。'
  }
  choosePhoto(null)

  const pilots = [
    {avg:15, mistakes:1, review:'平均节省 30 分钟，却有一单误发。暂停自动发送，先查明选片、复核、发送中哪一步失效，保留人工确认。'},
    {avg:21, mistakes:0, review:'平均节省 24 分钟，本轮未误发。达到小范围扩试条件。20 单无误发仍然不能保证零风险，需要继续记录异常并保留暂停机制。'}
  ]
  function pilot(i) {
    const item = pilots[i]
    select('#pilot',i)
    $('#avg').textContent = item.avg + ' 分钟'
    $('#trial').style.width = 100 * item.avg / 45 + '%'
    $('#saved').textContent = (45-item.avg) + ' 分钟'
    $('#mistake').textContent = item.mistakes + ' / 20'
    $('#mistake').style.color = item.mistakes ? 'var(--gold)' : 'var(--mint)'
    $('#verdict').textContent = item.review
    $('#verdict').hidden = true
    $('#review').setAttribute('aria-expanded','false')
    $('#review').textContent = '查看对照分析'
  }
  list('#pilot button').forEach((button,i) => { button.onclick = () => pilot(i) })
  $('#review').onclick = () => {
    const box = $('#verdict')
    box.hidden = !box.hidden
    $('#review').setAttribute('aria-expanded',String(!box.hidden))
    $('#review').textContent = box.hidden ? '查看对照分析' : '收起分析'
  }
  pilot(0)

  function openNotes() {
    const n = state.done.filter(Boolean).length
    $('#summary').textContent = n === 5
      ? '五章自测全部通过。换一个真实需求，试着用两分钟说清你的决定、证据和停止条件。'
      : '已完成 ' + n + ' / 5 章。点击章节标题可返回编辑。笔记不会上传。'
    $('#notebook').replaceChildren(...units.map((unit,i) => {
      const entry = document.createElement('div')
      const jump = document.createElement('button')
      const text = document.createElement('p')
      jump.textContent = (state.done[i] ? '✓ ' : '') + pad(i+1) + '　' + titleOf(i) + ' →'
      jump.onclick = () => { notebook.close(); go(i) }
      text.textContent = state.notes[i].trim() || '尚未填写 · ' + unit.task
      entry.append(jump,text)
      return entry
    }))
    notebook.showModal()
    notebook.scrollTop = 0
  }
  list('[data-notes]').forEach(button => { button.onclick = openNotes })
  $('#dismiss').onclick = () => notebook.close()
  $('#clear').onclick = () => {
    if (!confirm('清空本浏览器中的五章进度、练习和笔记？清空后无法恢复，建议先导出。')) return
    try { localStorage.removeItem(storageKey) }
    catch { $('#summary').textContent = '浏览器禁止访问存储，未能清空记录。'; return }
    history.replaceState(null,'',location.pathname + location.search)
    location.reload()
  }
  $('#download').onclick = () => {
    const output = ['# Builder 的产品课 · 我的决策笔记','练习使用模拟案例。真实项目中的假设仍需单独验证。']
    units.forEach((unit,i) => {
      output.push('## '+pad(i+1)+' '+titleOf(i)+(state.done[i] ? '（已完成）' : ''),unit.task,state.notes[i].trim() || '（未填写）')
      if (i === 1) output.push('模拟估算　'+$('#math').textContent+' = '+$('#hours').textContent)
      if (state.quiz[i] !== null) output.push('自测　'+unit.question,'我的选择　'+unit.answers[state.quiz[i]],unit.reasons[state.quiz[i]])
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([output.join('\n\n')],{type:'text/markdown;charset=utf-8'}))
    a.download = 'Builder-产品决策笔记.md'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href),5000)
  }
  route()
})()
