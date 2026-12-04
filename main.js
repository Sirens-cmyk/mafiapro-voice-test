import { Room, RoomEvent, Track, TokenSource } from 'livekit-client';
import './style.css';

const app = document.querySelector('#app');
let room = null;
let micOn = false;
let cameraOn = false;

app.innerHTML = `
  <main class="shell">
    <header>
      <div class="eyebrow">MAFIA PRO · LAB</div>
      <h1>آزمایش صدای مافیا پرو</h1>
      <p class="sub">اتاق آزمایشی مستقل LiveKit — بدون اتصال به بازی اصلی</p>
    </header>

    <section class="panel" id="joinPanel">
      <label>شناسه Development Token Server</label>
      <input id="tokenId" autocomplete="off" placeholder="شناسه‌ای که زیر گزینه Development token server است" />
      <div class="hint">این شناسه Secret نیست؛ با API Secret اشتباه نگیرید.</div>

      <label>نام بازیکن</label>
      <input id="playerName" maxlength="32" placeholder="مثلاً hos" />

      <label>نام اتاق</label>
      <input id="roomName" maxlength="48" value="mafia-test-01" dir="ltr" />

      <button id="connectBtn" class="primary">ورود به اتاق آزمایشی</button>
      <p class="warning">این ابزار فقط برای تست است. Development Token Server برای نسخه عمومی یا تولیدی امن نیست.</p>
      <p id="error" class="error" role="alert"></p>
    </section>

    <section class="panel hidden" id="roomPanel">
      <div class="roomHead">
        <div>
          <div class="eyebrow">اتاق فعال</div>
          <h2 id="roomTitle">mafia-test-01</h2>
        </div>
        <span id="status" class="status">در حال اتصال…</span>
      </div>
      <div class="controls">
        <button id="micBtn" class="control">🎙 روشن کردن میکروفون</button>
        <button id="cameraBtn" class="control secondary">📷 روشن کردن دوربین</button>
        <button id="leaveBtn" class="danger">خروج از اتاق</button>
      </div>
      <h3>بازیکنان حاضر</h3>
      <ul id="participants" class="participants"></ul>
      <div id="media" class="media"></div>
      <p class="hint">برای تست سه‌نفره، هر سه گوشی از همین آدرس، همین شناسه و همین نام اتاق استفاده کنند؛ نام بازیکن هر گوشی متفاوت باشد.</p>
    </section>

    <footer>نسخه آزمایشی مستقل · MafiaPro Voice Test</footer>
  </main>
`;

const $ = (id) => document.getElementById(id);
const setError = (message = '') => $('error').textContent = message;

function addParticipant(identity, isLocal = false) {
  const id = `p-${CSS.escape(identity)}`;
  if (document.getElementById(id)) return;
  const li = document.createElement('li');
  li.id = id;
  li.textContent = `${identity}${isLocal ? ' (شما)' : ''}`;
  $('participants').appendChild(li);
}

function removeParticipant(identity) {
  document.getElementById(`p-${CSS.escape(identity)}`)?.remove();
}

function attachTrack(track, participant) {
  const element = track.attach();
  element.dataset.identity = participant.identity;
  if (track.kind === Track.Kind.Audio) {
    element.autoplay = true;
    element.controls = false;
    $('media').appendChild(element);
  } else {
    element.className = 'video';
    element.autoplay = true;
    element.playsInline = true;
    element.muted = participant.isLocal;
    $('media').appendChild(element);
  }
}

function detachTrack(track) {
  track.detach().forEach(el => el.remove());
}

async function connect() {
  setError('');
  const tokenServerId = $('tokenId').value.trim();
  const name = $('playerName').value.trim();
  const roomName = $('roomName').value.trim();

  if (!tokenServerId || !name || !roomName) {
    setError('شناسه سرور آزمایشی، نام بازیکن و نام اتاق را وارد کنید.');
    return;
  }

  $('connectBtn').disabled = true;
  $('connectBtn').textContent = 'در حال اتصال…';

  try {
    const tokenSource = TokenSource.developmentTokenServer(tokenServerId);
    const { serverUrl, participantToken } = await tokenSource.fetch({ roomName });
    room = new Room({ adaptiveStream: true, dynacast: true });

    room
      .on(RoomEvent.Connected, () => {
        $('status').textContent = 'متصل';
        $('status').classList.add('online');
      })
      .on(RoomEvent.Disconnected, () => {
        $('status').textContent = 'قطع اتصال';
        $('status').classList.remove('online');
      })
      .on(RoomEvent.ParticipantConnected, p => addParticipant(p.identity))
      .on(RoomEvent.ParticipantDisconnected, p => removeParticipant(p.identity))
      .on(RoomEvent.TrackSubscribed, (track, publication, participant) => attachTrack(track, participant))
      .on(RoomEvent.TrackUnsubscribed, (track) => detachTrack(track));

    await room.connect(serverUrl, participantToken);
    await room.localParticipant.setName(name);
    addParticipant(room.localParticipant.identity, true);
    room.remoteParticipants.forEach(p => addParticipant(p.identity));
    $('roomTitle').textContent = roomName;
    $('joinPanel').classList.add('hidden');
    $('roomPanel').classList.remove('hidden');
    $('status').textContent = 'متصل — میکروفون خاموش';
    $('status').classList.add('online');
  } catch (err) {
    console.error(err);
    setError(`اتصال انجام نشد: ${err?.message || 'خطای نامشخص'}`);
    room?.disconnect();
    room = null;
  } finally {
    $('connectBtn').disabled = false;
    $('connectBtn').textContent = 'ورود به اتاق آزمایشی';
  }
}

async function toggleMic() {
  if (!room) return;
  try {
    micOn = !micOn;
    await room.localParticipant.setMicrophoneEnabled(micOn);
    $('micBtn').textContent = micOn ? '🔇 خاموش کردن میکروفون' : '🎙 روشن کردن میکروفون';
    $('micBtn').classList.toggle('active', micOn);
    $('status').textContent = micOn ? 'متصل — میکروفون روشن' : 'متصل — میکروفون خاموش';
  } catch (err) {
    micOn = false;
    setError(`دسترسی میکروفون ممکن نشد: ${err?.message || ''}`);
  }
}

async function toggleCamera() {
  if (!room) return;
  try {
    cameraOn = !cameraOn;
    await room.localParticipant.setCameraEnabled(cameraOn);
    $('cameraBtn').textContent = cameraOn ? '📷 خاموش کردن دوربین' : '📷 روشن کردن دوربین';
    $('cameraBtn').classList.toggle('active', cameraOn);
  } catch (err) {
    cameraOn = false;
    setError(`دسترسی دوربین ممکن نشد: ${err?.message || ''}`);
  }
}

async function leave() {
  if (room) await room.disconnect();
  room = null;
  micOn = false;
  cameraOn = false;
  $('participants').innerHTML = '';
  $('media').innerHTML = '';
  $('roomPanel').classList.add('hidden');
  $('joinPanel').classList.remove('hidden');
  $('status').classList.remove('online');
}

$('connectBtn').addEventListener('click', connect);
$('micBtn').addEventListener('click', toggleMic);
$('cameraBtn').addEventListener('click', toggleCamera);
$('leaveBtn').addEventListener('click', leave);
