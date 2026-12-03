export class CampusRoom {
  constructor(onEvent) {
    this.onEvent=onEvent;this.id=crypto.randomUUID().slice(0,8);this.connections=new Map();this.states=new Map();this.room='';this.local=null;this.isHost=false;this.active=false;this.lastSent=0;
    this.channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('boynton-hill-local'):null;
    this.channel?.addEventListener('message',e=>{if(this.active&&e.data.room===this.room&&e.data.sender!==this.id)this.receive(e.data.message);});
  }
  event(type,detail){this.onEvent({type,...detail});}
  async open(code,create=false) {
    this.close();this.room=(code||crypto.randomUUID().slice(0,6)).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12);this.isHost=create;this.active=true;
    this.event('status',{text:'Connecting…',room:this.room});
    if(!window.Peer){this.event('error',{text:'Multiplayer library could not load. Solo exploration still works.'});return;}
    const target='boynton-hill-v1-'+this.room;
    this.peer=new window.Peer(create?target:undefined,{debug:0});
    const peer=this.peer;
    this.timeout=setTimeout(()=>{if(peer===this.peer&&!this.connected)this.event('error',{text:'Could not reach the room. Check the code or try another network. Solo remains available.'});},14000);
    peer.on('open',()=>{
      if(peer!==this.peer)return;
      if(create){this.connected=true;clearTimeout(this.timeout);this.event('status',{text:'Room open · '+this.room,room:this.room});}
      else this.attach(peer.connect(target,{reliable:true,serialization:'json'}));
    });
    peer.on('connection',c=>{if(create&&this.connections.size<7)this.attach(c);else c.close();});
    peer.on('error',err=>{if(peer!==this.peer)return;const msg=err.type==='unavailable-id'?'That room already exists. Join it or create a new one.':err.type==='peer-unavailable'?'Room not found. Ask your friend to keep their room open.':'Connection unavailable on this network. You can keep exploring solo.';this.event('error',{text:msg});});
    peer.on('disconnected',()=>{if(peer===this.peer)this.event('status',{text:'Connection lost. Reopen Friends to reconnect.'});});
  }
  attach(c) {
    c.on('open',()=>{
      if(!this.active)return c.close();this.connections.set(c.peer,c);this.connected=true;clearTimeout(this.timeout);this.event('status',{text:(this.isHost?'Room open':'Connected')+' · '+this.room,room:this.room});
      if(this.local)c.send({type:'state',player:this.local});
      if(this.isHost)for(const player of this.states.values())c.send({type:'state',player});
    });
    c.on('data',message=>{
      if(!this.active||!message||typeof message!=='object')return;
      this.receive(message);
      if(this.isHost)for(const other of this.connections.values())if(other!==c&&other.open)other.send(message);
    });
    c.on('close',()=>{this.connections.delete(c.peer);if(!this.isHost&&this.active){this.states.clear();this.event('reset',{});this.event('status',{text:'The host left. Create or join another room.'});this.connected=false;}});
    c.on('error',()=>this.event('status',{text:'A player disconnected.'}));
  }
  valid(p){return p&&typeof p.id==='string'&&p.id.length<40&&[p.x,p.z,p.rotation].every(v=>typeof v==='number'&&Number.isFinite(v))&&Math.abs(p.x)<550&&Math.abs(p.z)<650&&(p.y===undefined||(Number.isFinite(p.y)&&Math.abs(p.y)<150));}
  receive(m) {
    if(m.type==='state'&&this.valid(m.player)&&m.player.id!==this.id){const p={...m.player,name:String(m.player.name||'Visitor').slice(0,24),color:/^#[0-9a-f]{6}$/i.test(m.player.color)?m.player.color:'#923d3b',lastSeen:performance.now()};this.states.set(p.id,p);this.event('player',{player:p});}
    if(m.type==='chat'&&typeof m.text==='string')this.event('chat',{name:String(m.name||'Visitor').slice(0,24),text:m.text.slice(0,180)});
    if(m.type==='wave'&&typeof m.id==='string')this.event('wave',{id:m.id});
    if(m.type==='leave'&&typeof m.id==='string'){this.states.delete(m.id);this.event('leave',{id:m.id});}
  }
  broadcast(message) {
    if(!this.active)return;
    for(const c of this.connections.values())if(c.open)c.send(message);
    this.channel?.postMessage({room:this.room,sender:this.id,message});
  }
  update(player,time) {
    this.local={...player,id:this.id};
    if(this.active&&time-this.lastSent>70){this.broadcast({type:'state',player:this.local});this.lastSent=time;}
    for(const [id,p] of this.states)if(time-p.lastSeen>6000){this.states.delete(id);this.event('leave',{id});}
  }
  chat(name,text){this.broadcast({type:'chat',name,text});this.event('chat',{name,text});}
  wave(){this.broadcast({type:'wave',id:this.id});}
  close() {
    if(this.active)this.broadcast({type:'leave',id:this.id});
    this.active=false;this.connected=false;clearTimeout(this.timeout);this.peer?.destroy();this.peer=null;this.connections.clear();this.states.clear();this.event('reset',{});
  }
}
