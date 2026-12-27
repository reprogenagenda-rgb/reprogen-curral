const assert = require('node:assert/strict')
const fs = require('node:fs')
const { test } = require('node:test')
const vm = require('node:vm')
const { randomUUID } = require('node:crypto')

const [animals, script] = fs.readFileSync('dist/index.html', 'utf8')
  .split('application/json">')[1].split('</script><script>')
const scripts = ['config', 'nuvem'].map(f => fs.readFileSync('dist/' + f + '.js', 'utf8'))
const account = 'conta-modelo'
const slot = 'rp.curral.' + account
const herdID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

function response(status, body) {
  return {status, ok: status >= 200 && status < 300, json: async () => body}
}

function openApp(storage = new Map()) {
  const nodes = new Map()
  const element = id => {
    if (!nodes.has(id)) nodes.set(id, {value: '', innerHTML: '', textContent: ''})
    return nodes.get(id)
  }
  element('db').textContent = animals
  const context = vm.createContext({
    crypto: {randomUUID}, AbortSignal, URL, Blob, console, setTimeout, clearTimeout, setInterval, clearInterval,
    document: {getElementById: element, querySelector: selector => selector==='.brand small'?element(selector):null, body: {classList: {toggle() {}}}},
    window: {scrollTo() {}}, location: {pathname: '/', reload() { reloaded++ }},
    navigator: {onLine: false}, addEventListener() {}, confirm: () => true, alert() {},
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    }
  })
  let reloaded = 0
  const run = expr => vm.runInContext(expr, context)
  run(script.split('</script>')[0])
  context.window = context
  context.scrollTo = () => {}
  scripts.forEach(run)
  storage.set('rp.auth.1', JSON.stringify({user: {id: account}, access_token: 'simulado', expires_at: 9999999999}))
  run("profile=JSON.parse(localStorage.getItem(authKey));storeKey='rp.curral.conta-modelo'")
  return {context, run, element, storage, reloadCount: () => reloaded}
}

test('A consulta avisa na abertura e permite lançar sem rede', () => {
  const {run, element} = openApp()
  run(`activate({envio:'${herdID}',dados:db,titular:'outra-conta'});home()`)
  assert.match(element('app').innerHTML, /Esta conta só consulta esta fazenda/)
  assert.match(element('app').innerHTML, /Iniciar manejo/)
  assert.match(element('app').innerHTML, /Lançamentos rápidos/)
  run('quickMenu()')
  assert.equal(run('page'), 'quick')
  run(`activate({envio:'${herdID}',dados:db,titular:'${account}'});home()`)
  assert.doesNotMatch(element('app').innerHTML, /Esta conta só consulta/)
})

function sample(app, status = 403) {
  app.run(`activate({envio:'',dados:db});put([{
    envio:crypto.randomUUID(), farm:rows[0][0], date:'2026-12-27', end:true,
    team:'Equipe Teste', ops:['Morte'], filters:{}, records:[{id:'A001',values:{},issues:[]}]
  }])`)
  app.context.fetch = async () => response(status)
  return app.run('sendPending()')
}

test('O motivo aparece no histórico após reabrir e nunca marca a recusa como enviada', async () => {
  const app = openApp()
  await sample(app)
  const stored = app.storage.get(slot)
  const second = openApp(app.storage)
  second.run("activate({envio:'',dados:db});historyPage()")
  assert.match(second.element('app').innerHTML, /Recusados pela nuvem/)
  assert.match(second.element('app').innerHTML, /Morte · Fazenda Modelo · 27\/12\/2026/)
  assert.match(second.element('app').innerHTML, /não tem permissão.*HTTP 403/)
  assert.equal(second.run('queue().length'), 1)
  assert.equal(second.storage.get(slot), stored)
  assert.equal(second.storage.get(slot + JSON.parse(stored)[0].envio), undefined)
  second.context.fetch = async () => response(201)
  await second.run('sendPending()')
  second.run('historyPage()')
  assert.doesNotMatch(second.element('app').innerHTML, /HTTP 403/)
  assert.equal(second.storage.get(slot), stored)
  assert.equal(second.run('queue().length'), 0)
})

test('Uma base antiga abre offline e busca só o titular ao recuperar a rede', async () => {
  const {run, context} = openApp()
  const requests = []
  context.fetch = async (url, options) => {
    const query = new URL(url).searchParams
    requests.push([options.method, query.get('select'), query.get('envio')])
    return response(200, [{titular: 'outra-conta'}])
  }
  context.saved = []
  run(`herdCache=async (packet,farm)=>saved.push([packet.titular,farm]);
    activate({envio:'${herdID}',dados:db,history:[]})`)
  assert.equal(run('somenteConsulta()'), false)
  assert.deepEqual(requests, [])
  context.navigator.onLine = true
  await run('refreshHerdOwner()')
  assert.deepEqual(requests, [['GET','titular','eq.' + herdID]])
  assert.equal(run('somenteConsulta()'), true)
  assert.deepEqual(JSON.parse(JSON.stringify(context.saved)), [['outra-conta','Fazenda Modelo']])
  await run('refreshHerdOwner()')
  assert.equal(requests.length, 1)
})

test('A descarga do rebanho inclui o titular e guarda o dado junto com a base', async () => {
  const {context, run} = openApp()
  context.navigator.onLine = true
  context.onlineHerd = JSON.parse(animals)
  context.saved = []
  let received
  context.fetch = async (url, opts) => {
    received = new URL(url)
    assert.equal(opts.method, 'GET')
    assert.equal(received.searchParams.get('select'), 'envio,titular,dados')
    return response(200, [{envio: herdID, titular: 'outra-conta', dados: context.onlineHerd}])
  }
  run(`herdOptions=[{envio:'${herdID}',fazenda:db[1][0][0],animais:db[1].length}];
    prepareCycles=async()=>{};herdCache=async (packet,farm)=>packet?saved.push([packet.titular,farm]):null;
    sendPending=async()=>{}`)
  await run('selectHerd(0)')
  assert.equal(received.searchParams.get('envio'), 'eq.' + herdID)
  assert.equal(run('somenteConsulta()'), true)
  assert.deepEqual(JSON.parse(JSON.stringify(context.saved)), [['outra-conta','Fazenda Modelo']])
})

test('A atualização mantém dados recusados e espera a sessão aberta ou o envio normal', async () => {
  const app = openApp()
  await sample(app, 422)
  const original = app.storage.get(slot)
  app.run('available=true')
  await app.run('appUpdateAction()')
  assert.equal(app.reloadCount(), 1)
  assert.equal(app.storage.get(slot), original)
  const saved = JSON.parse(original)
  const next = {...saved[0], envio: randomUUID()}
  app.storage.set(slot, JSON.stringify([...saved, next]))
  await app.run('appUpdateAction()')
  assert.equal(app.reloadCount(), 1, 'a sessão que ainda deve ser enviada protege a atualização')
  delete next.end
  app.storage.set(slot, JSON.stringify([...saved, next]))
  await app.run('appUpdateAction()')
  assert.equal(app.reloadCount(), 1, 'o manejo aberto protege a atualização')
})

test('Conflito só confirma quando a nuvem comprova a chegada do envio', async () => {
  const app = openApp()
  await sample(app, 409)
  app.context.fetch = async (_url, opts) => opts.method==='POST'?response(409):response(403)
  await app.run('sendPending()')
  assert.equal(app.run('queue().length'), 1)
  assert.doesNotMatch(app.run('queueStatus()'), /recusado/)
  const packet = JSON.parse(app.storage.get(slot))[0]
  app.context.fetch = async (_url, opts) => opts.method==='POST'?response(409):response(200,[{envio: packet.envio}])
  await app.run('sendPending()')
  assert.equal(app.run('queue().length'), 0)
  assert.equal(JSON.parse(app.storage.get(slot)).length, 1)
})
