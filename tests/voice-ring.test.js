const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const {join} = require("node:path");

test("la couronne suit bien les deux sources et ne simule pas une voix au repos", () => {
  let pending, activity = 0, disconnects = 0, closed = 0;
  class AC {
    state = "running";
    createAnalyser() {
      return {
        frequencyBinCount: 128,
        getByteFrequencyData(array) { array.fill(this.source.amplitude); },
      };
    }
    createMediaStreamSource(source) {
      return {connect(a){a.source=source;},disconnect(){disconnects++;}};
    }
    close(){closed++;return Promise.resolve();}
  }
  const ctx={
    setTransform(){}, clearRect(){activity=0;}, beginPath(){}, stroke(){},
    moveTo(x,y){this.x=x;this.y=y;},
    lineTo(x,y){activity=Math.max(activity,Math.hypot(this.x-x,this.y-y));},
  };
  const canvas={clientWidth:250,clientHeight:236,getContext:()=>ctx};
  const window={AudioContext:AC};
  const code=readFileSync(join(__dirname,'../js/voice-widget.js'),'utf8');
  vm.runInNewContext(code.replace("window.TCAVoice = { open: open };","window.ring = makeRing;"),{
    window,
    requestAnimationFrame(cb){pending=cb;return 1;},
    cancelAnimationFrame(){pending=undefined;},
  });
  const ring=window.ring(canvas);
  ring.start();pending(0);
  const baseline=activity;
  assert.ok(Math.abs(baseline-4)<0.01);
  const input={amplitude:0},output={amplitude:240}, player={paused:true,volume:1};
  ring.prepare();ring.listen('user',input);ring.listen('bot',output,player);
  pending(100);assert.equal(activity,baseline);
  input.amplitude=200;pending(200);assert.ok(activity>baseline+5);
  input.amplitude=0;pending(300);assert.equal(activity,baseline);
  player.paused=false;pending(400);assert.ok(activity>baseline+5);
  player.muted=true;pending(500);assert.equal(activity,baseline);
  ring.mute();pending(600);assert.equal(activity,baseline);
  assert.equal(disconnects,2);assert.equal(closed,1);
});
