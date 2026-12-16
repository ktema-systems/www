// The eye of a real robot, bridged onto the board.
//
// SpiderPi Pro speaks ROS 1, and a place is read from a record: no window in the frame ever opens a socket to a robot.
// So the robot is reached here, by a process on the host, and what leaves it is a picture an element can hold. The
// frames arrive as JPEG over rosbridge and are served again as a multipart stream, which is the one kind of live
// picture an image element draws without a player.
//
//   node tools/camera.mjs --robot ws://192.168.1.20:9090
//   node tools/camera.mjs --still path/to/frame.jpg          a dry run with no robot
//
// The port is 8800 because 8790 is the demonstration's own room, which the dev server starts beside the app.
//
// The robot side, once its own control works:
//
//   rostopic list | grep camera                              what the camera publishes
//   roslaunch rosbridge_server rosbridge_websocket.launch     port 9090, which this reaches
//
// The stream is /spiderpi.mjpg and the last frame is /spiderpi.jpg. A place that wants it declares the view with
// `"medium": "image"`, because a stream of stills and a video are drawn differently.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { WebSocket } from 'ws';

const DEFAULT_TOPIC = '/camera/image_raw/compressed';
const DEFAULT_PORT = 8800;
/** How often a client is handed a frame, in pictures a second. */
const RATE = 12;
/** How many frames a subscription may queue: one picture is the whole of what is wanted. */
const QUEUE = 1;

const options = { robot: '', still: null, topic: DEFAULT_TOPIC, port: DEFAULT_PORT };
const argv = process.argv.slice(2);
for (let index = 0; index < argv.length; index += 1) {
  const flag = argv[index];
  const value = argv[index + 1];
  switch (flag) {
    case '--robot':
      options.robot = value;
      index += 1;
      break;
    case '--still':
      options.still = value;
      index += 1;
      break;
    case '--topic':
      options.topic = value;
      index += 1;
      break;
    case '--port':
      options.port = Number(value);
      index += 1;
      break;
    case '-h':
    case '--help':
      console.log(
        'usage: node tools/camera.mjs --robot ws://HOST:9090 [--topic /camera/image_raw/compressed] [--port 8800]\n' +
          '       node tools/camera.mjs --still frame.jpg [--port 8800]',
      );
      process.exit(0);
      break;
    default:
      console.error(`camera: unknown argument ${flag}`);
      process.exit(2);
  }
}

/** The newest frame, and how many have arrived, which is what `/health` reports. */
let latest = null;
let arrived = 0;
let lastAt = 0;

if (options.still) {
  latest = readFileSync(options.still);
  arrived = 1;
  lastAt = Date.now();
  console.log(`camera: serving ${options.still} (${latest.length} bytes) with no robot`);
}

function connect() {
  const socket = new WebSocket(options.robot);
  socket.on('open', () => {
    socket.send(
      JSON.stringify({
        op: 'subscribe',
        id: 'frame',
        topic: options.topic,
        type: 'sensor_msgs/CompressedImage',
        throttle_rate: Math.round(1000 / RATE),
        queue_length: QUEUE,
      }),
    );
    console.log(`camera: subscribed to ${options.topic} on ${options.robot}`);
  });
  socket.on('message', (data) => {
    let message;
    try {
      message = JSON.parse(data.toString());
    } catch {
      return;
    }
    // A compressed image is a base64 JPEG. Anything else on this socket is the bridge talking, not the camera.
    if (message.op !== 'publish' || !message.msg || typeof message.msg.data !== 'string') return;
    latest = Buffer.from(message.msg.data, 'base64');
    arrived += 1;
    lastAt = Date.now();
    if (arrived === 1) console.log('camera: first frame');
  });
  socket.on('error', (error) => console.error(`camera: ${error.message}`));
  socket.on('close', () => {
    console.error('camera: the robot closed the socket; reconnecting in two seconds');
    setTimeout(connect, 2000);
  });
}

if (options.robot) connect();

function header(response, type) {
  response.writeHead(200, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    // The board is read from its own origin, which is not this one when the app is not the dev server.
    'Access-Control-Allow-Origin': '*',
  });
}

createServer((request, response) => {
  const path = (request.url ?? '/').split('?')[0];
  if (path === '/health') {
    header(response, 'application/json');
    response.end(
      JSON.stringify({
        frames: arrived,
        age_ms: lastAt ? Date.now() - lastAt : null,
        topic: options.topic,
      }),
    );
    return;
  }
  if (path === '/spiderpi.jpg') {
    if (!latest) {
      response.writeHead(503, { 'Access-Control-Allow-Origin': '*' });
      response.end('no frame yet');
      return;
    }
    header(response, 'image/jpeg');
    response.end(latest);
    return;
  }
  if (path === '/spiderpi.mjpg') {
    header(response, 'multipart/x-mixed-replace; boundary=frame');
    // One picture per tick rather than one per arrival: a client that cannot keep up drops frames instead of queueing
    // them, which is what a phone on a robot's own access point needs.
    const timer = setInterval(() => {
      if (!latest) return;
      response.write(`--frame\r\nContent-Type: image/jpeg\r\nContent-Length: ${latest.length}\r\n\r\n`);
      response.write(latest);
      response.write('\r\n');
    }, 1000 / RATE);
    request.on('close', () => clearInterval(timer));
    return;
  }
  response.writeHead(404, { 'Access-Control-Allow-Origin': '*' });
  response.end('try /spiderpi.mjpg, /spiderpi.jpg or /health');
}).listen(options.port, () => {
  console.log(`camera: http://127.0.0.1:${options.port}/spiderpi.mjpg`);
});
