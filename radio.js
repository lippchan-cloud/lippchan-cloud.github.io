// Synthesize short stereo loops locally. No audio context is created until the first click.
(() => {
  const toggle = document.getElementById('audio-switch')
  const play = document.getElementById('play')
  const skip = document.getElementById('skip-track')
  const volume = document.getElementById('volume')
  const title = document.getElementById('track')
  const toast = document.getElementById('toast')
  if (!window.AudioContext || !window.OfflineAudioContext) return

  // Four beats per bar. Each lead entry is a MIDI pitch on an eighth note, with 0 for rests.
  const songs = [
    {
      name: '月光湖畔', bpm: 68, wave: 'sine',
      chords: [[41,57,60,64],[40,55,59,62],[38,53,57,60],[36,52,55,59]],
      lead: [
        [76,0,0,72,0,0,69,0], [0,0,67,0,71,0,0,0],
        [69,0,0,65,0,0,64,0], [67,0,0,0,0,0,0,0],
        [0,72,0,76,79,0,76,0], [0,0,74,0,71,0,67,0],
        [69,0,72,0,0,69,0,0], [67,0,0,64,0,0,0,0]
      ]
    },
    {
      name: '街角晚风', bpm: 84, wave: 'triangle',
      chords: [[43,55,59,62],[42,57,62,66],[40,55,59,64],[45,57,61,64]],
      lead: [
        [0,0,71,74,0,0,78,0], [76,0,74,0,0,69,0,0],
        [0,71,0,74,0,0,67,0], [69,0,0,0,0,0,0,0],
        [79,0,0,78,0,0,74,0], [76,0,0,74,0,69,0,0],
        [71,0,0,0,74,0,0,71], [69,0,0,0,0,0,0,0]
      ]
    },
    {
      name: '星云来信', bpm: 60, wave: 'sine',
      chords: [[39,55,58,62],[43,58,62,65],[41,56,60,63],[46,56,62,65]],
      lead: [
        [70,0,0,0,74,0,0,0], [0,0,75,0,77,0,0,0],
        [0,0,72,0,0,68,0,0], [70,0,0,0,0,0,0,0],
        [79,0,0,0,77,0,75,0], [74,0,0,0,0,0,70,0],
        [0,0,68,0,0,0,67,0], [65,0,0,0,0,0,0,0]
      ]
    }
  ]

  async function renderLoop(song) {
    const beat = 60 / song.bpm
    const seconds = song.lead.length * 4 * beat
    const studio = new OfflineAudioContext(2, Math.ceil(seconds * 32000), 32000)
    const echo = studio.createDelay(2)
    echo.delayTime.value = beat * .75
    const tail = studio.createGain()
    tail.gain.value = .22
    echo.connect(tail).connect(studio.destination)
    tail.connect(echo)

    function note(key, start, length, strength, pan, wave = 'sine') {
      const osc = studio.createOscillator()
      const envelope = studio.createGain()
      const stereo = studio.createStereoPanner()
      stereo.pan.value = pan
      osc.type = wave
      osc.frequency.value = 440 * 2 ** ((key - 69) / 12)
      const gain = envelope.gain
      gain.setValueAtTime(0, start)
      gain.linearRampToValueAtTime(strength, start + .03)
      gain.exponentialRampToValueAtTime(.0001, start + length)
      osc.connect(envelope).connect(stereo)
      stereo.connect(studio.destination)
      stereo.connect(echo)
      osc.start(start)
      osc.stop(start + length)
    }

    song.lead.forEach((measure, bar) => {
      const chord = song.chords[bar % song.chords.length]
      const start = bar * 4 * beat
      note(chord[0], start, 5 * beat, .28, 0)
      chord.slice(1).forEach((pitch, i) => {
        note(pitch, start + i * .35 * beat, 4.5 * beat, .13, (i - 1) * .5)
      })
      measure.forEach((pitch, i) => {
        if (!pitch) return
        const time = start + i * beat / 2
        note(pitch, time, 2.9 * beat, .19, .12, song.wave)
        note(pitch + 12, time, 1.15 * beat, .035, -.3)
      })
    })
    const audio = await studio.startRendering()
    // Fade the echo out at the end so the loop restarts without a click.
    for (let channel = 0; channel < 2; channel++) {
      const data = audio.getChannelData(channel)
      for (let i = 1; i <= 6400; i++) data[data.length - i] *= i / 6400
    }
    return audio
  }

  let context, output, source, noticeTimer
  let track = 0
  let playing = false

  function reflectState(active) {
    playing = active
    for (const button of [play, toggle]) {
      button.setAttribute('aria-pressed', String(active))
      button.title = (active ? '暂停' : '播放') + '环境音乐 · ' + songs[track].name
      button.setAttribute('aria-label', button.title)
    }
    play.querySelector('use').setAttribute('href', active ? '#pause' : '#play-symbol')
    title.textContent = songs[track].name
  }

  async function changePlayback(next = false) {
    const buttons = [toggle, play, skip]
    buttons.forEach(button => button.disabled = true)
    try {
      if (!context) {
        context = new AudioContext()
        output = context.createGain()
        output.gain.value = volume.value / 100
        output.connect(context.destination)
      }

      if (playing && !next) {
        await context.suspend()
        reflectState(false)
        return
      }
      await context.resume()
      if (next || !source) {
        const index = next ? (track + 1) % songs.length : track
        const buffer = await renderLoop(songs[index])
        source?.stop()
        source = context.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.connect(output)
        source.start()
        track = index
      }
      reflectState(true)
    } catch {
      toast.textContent = '音乐暂时无法播放，请检查浏览器的声音权限。'
      clearTimeout(noticeTimer)
      noticeTimer = setTimeout(() => { toast.textContent = '' }, 4000)
    } finally {
      buttons.forEach(button => button.disabled = false)
    }
  }

  toggle.addEventListener('click', () => changePlayback())
  play.addEventListener('click', () => changePlayback())
  skip.addEventListener('click', () => changePlayback(true))
  volume.addEventListener('input', () => {
    if (output) output.gain.setTargetAtTime(volume.value / 100, context.currentTime, .03)
  })
  reflectState(false)
  toggle.hidden = false
  document.querySelector('.radio').hidden = false
})()
