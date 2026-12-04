let responseChart, cpuChart;
const $ = id => document.getElementById(id);
const fmt = n => Number(n || 0).toLocaleString();

function progress(value) {
  return `<div class="bar"><span style="width:${Math.max(0,Math.min(100,value))}%"></span></div>`;
}
function renderServers(servers) {
  $("serverGrid").innerHTML = servers.map(s => `
    <article class="server-card">
      <div class="server-head">
        <div><div class="server-name">${s.name}</div><div class="server-id">${s.id} · ${fmt(s.requests)} requests</div></div>
        <span class="online">● ${s.status}</span>
      </div>
      <div class="load-number">${s.predicted_load.toFixed(1)}%</div>
      <div class="load-caption">PREDICTED FUTURE LOAD</div>
      <div class="bar-label"><span>CPU utilization</span><b>${s.cpu.toFixed(1)}%</b></div>${progress(s.cpu)}
      <div class="bar-label"><span>Memory utilization</span><b>${s.memory.toFixed(1)}%</b></div>${progress(s.memory)}
      <div class="server-meta"><span>Response time</span><b>${s.response_time.toFixed(0)} ms</b></div>
    </article>`).join("");
}
function createCharts() {
  if (!window.Chart) return;
  const common = {responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:"#aaa7b8",usePointStyle:true,boxWidth:7,font:{size:10}}}},scales:{x:{ticks:{color:"#777589"},grid:{color:"#242433"}},y:{ticks:{color:"#777589"},grid:{color:"#242433"}}}};
  responseChart = new Chart($("responseChart"), {type:"line",data:{labels:[],datasets:[
    {label:"ML scheduler",data:[],borderColor:"#f34f9b",backgroundColor:"#f34f9b22",tension:.35},
    {label:"Round Robin",data:[],borderColor:"#8b83bd",backgroundColor:"#8b83bd22",tension:.35}
  ]},options:common});
  cpuChart = new Chart($("cpuChart"), {type:"line",data:{labels:[],datasets:[
    {label:"ML scheduler",data:[],borderColor:"#f34f9b",tension:.35},
    {label:"Round Robin",data:[],borderColor:"#8b83bd",tension:.35}
  ]},options:common});
}
function renderCharts(history) {
  if (!responseChart || !cpuChart) return;
  const labels = history.map(x => `#${x.tick}`);
  responseChart.data.labels = labels;
  responseChart.data.datasets[0].data = history.map(x => x.ml_response);
  responseChart.data.datasets[1].data = history.map(x => x.rr_response);
  cpuChart.data.labels = labels;
  cpuChart.data.datasets[0].data = history.map(x => x.ml_cpu);
  cpuChart.data.datasets[1].data = history.map(x => x.rr_cpu);
  responseChart.update("none"); cpuChart.update("none");
}
function render(data) {
  $("totalRequests").textContent = fmt(data.total_requests);
  $("mlResponse").textContent = data.ml_avg_response.toFixed(1);
  $("rrResponse").textContent = data.rr_avg_response.toFixed(1);
  $("mlCpu").textContent = data.ml_avg_cpu.toFixed(1);
  $("updatedAt").textContent = data.timestamp;
  renderServers(data.ml_servers);
  renderCharts(data.history);
}
async function api(url, method="GET") {
  const response = await fetch(url,{method});
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}
async function refresh() { try { render(await api("/api/state")); } catch(e) { console.error(e); } }
let running = false, timer = null;
async function step() { try { render(await api("/api/step","POST")); } catch(e) { stop(); alert("Simulation request failed. Check the Flask terminal."); } }
function stop() { running=false; clearInterval(timer); timer=null; $("runBtn").textContent="▶ Run simulation"; }
$("runBtn").addEventListener("click", () => {
  if (running) { stop(); return; }
  running=true; $("runBtn").textContent="Ⅱ Pause simulation"; step(); timer=setInterval(step,1200);
});
$("resetBtn").addEventListener("click", async () => {
  stop();
  try { render(await api("/api/reset","POST")); } catch(e) { alert("Could not reset simulation."); }
});
createCharts(); refresh();
setInterval(refresh,5000);
