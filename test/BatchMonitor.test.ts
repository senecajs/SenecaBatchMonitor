/* Copyright © 2024 Seneca Project Contributors, MIT License. */

import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

import Seneca from 'seneca'
// import SenecaMsgTest from 'seneca-msg-test'
// import { Maintain } from '@seneca/maintain'

import BatchMonitorDoc from '../src/BatchMonitorDoc'
import BatchMonitor from '../src/BatchMonitor'


describe('BatchMonitor', () => {
  test('load-plugin', async () => {
    assert.notEqual(BatchMonitorDoc, undefined)
    const seneca: any = Seneca({ legacy: false })
      .test()
      .use('@seneca/entity')
      .use(BatchMonitor)

    assert.notEqual(seneca.BatchMonitor, undefined)

    await seneca.ready()
  })


  test('options', async () => {
    const seneca = makeSeneca({
      kind: {
        episode: {
          field: 'episode_id',
          steps: [
            { name: 'ingest', },
            { name: 'extract', default: { x: 1 } },
          ]
        }
      }
    })
    await seneca.ready()

    // Each step gets an empty default unless it gives one.
    assert.deepEqual(seneca.find_plugin('BatchMonitor').options, {
      debug: false,
      kind: {
        episode: {
          field: 'episode_id',
          steps: [
            { name: 'ingest', default: {} },
            { name: 'extract', default: { x: 1 } },
          ]
        }
      }
    })
  })


  test('run-id', async () => {
    const seneca = makeSeneca({
      kind: {
        episode: {
          field: 'episode_id',
          steps: [{ name: 'ingest', }]
        }
      }
    })
    await seneca.ready()

    // Without a run id, the batch makes one.
    const batch = seneca.BatchMonitor('b0')
    assert.equal(typeof batch.run, 'string')
    assert.ok(batch.run.length > 0)

    await batch.entry('episode', 'ingest', 'e0', 'start', { podcast_id: 'p0' })

    const entries = await seneca.entity('sys/batch').list$()
    assert.equal(entries.length, 1)
    assert.partialDeepStrictEqual(entries[0], {
      batch: 'b0',
      run: batch.run,
      kind: 'episode',
      step: 'ingest',
      state: 'start',
      episode_id: 'e0',
      podcast_id: 'p0',
    })
  })


  test('BatchMonitor-basic', async () => {
    const seneca = makeSeneca({
      kind: {
        episode: {
          field: 'episode_id',
          steps: [
            { name: 'ingest', },
            { name: 'extract', },
            { name: 'audio', },
            { name: 'transcribe', },
            { name: 'chunk', },
          ]
        }
      }
    })

    const batch = seneca.BatchMonitor('b0', 'r0')

    await batch.entry('episode', 'ingest', 'e0', 'start', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'ingest', 'e1', 'start', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'ingest', 'e2', 'start', { podcast_id: 'p0' })
    await wait()

    // const bel = await seneca.entity('sys/batch').list$()
    // console.log(bel)

    const report = await batch.report('episode', { podcast_id: 'p0' })
    console.log(report.format())

    // const entry = batch.entry('episode','ingest','start')
    // entry.end()
  })


  test('BatchMonitor-multistep', async () => {
    const seneca = makeSeneca({
      kind: {
        episode: {
          field: 'episode_id',
          steps: [
            { name: 'ingest', },
            { name: 'extract', },
            { name: 'audio', },
            { name: 'transcribe', },
            { name: 'chunk', },
          ]
        }
      }
    })

    const batch = seneca.BatchMonitor('b0', 'r0')

    await batch.entry('episode', 'ingest', 'e0', 'start', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'ingest', 'e1', 'start', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'ingest', 'e2', 'start', { podcast_id: 'p0' })
    await wait()


    await batch.entry('episode', 'ingest', 'e0', 'done', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'extract', 'e0', 'start', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'audio', 'e0', 'start', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'transcribe', 'e0', 'start', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'chunk', 'e0', 'start', { podcast_id: 'p0' })
    await wait()

    await batch.entry('episode', 'ingest', 'e1', 'done', { podcast_id: 'p0' })
    await wait()


    // const bel = await seneca.entity('sys/batch').list$()
    // console.log(bel)

    const report = await batch.report('episode', { podcast_id: 'p0' })
    console.log(report.format())

    // const entry = batch.entry('episode','ingest','start')
    // entry.end()
  })


  test('BatchMonitor-curry', async () => {
    const seneca = makeSeneca({
      kind: {
        episode: {
          field: 'episode_id',
          steps: [
            { name: 'ingest', },
            { name: 'extract', },
            { name: 'audio', },
            { name: 'transcribe', },
            { name: 'chunk', },
          ]
        }
      }
    })

    const batch = seneca.BatchMonitor('b0', 'r0')
    const entry = batch.entry('episode', 'ingest', { podcast_id: 'p0' })

    await entry('e0', 'start')
    await wait()


    await entry('e1', 'start', { foo: 1 })
    await wait()

    /*
await batch.entry('episode', 'e2', 'ingest', 'start', { podcast_id: 'p0' })
await wait()


await batch.entry('episode', 'e0', 'ingest', 'done', { podcast_id: 'p0' })
await wait()

await batch.entry('episode', 'e0', 'extract', 'start', { podcast_id: 'p0' })
await wait()

await batch.entry('episode', 'e0', 'audio', 'start', { podcast_id: 'p0' })
await wait()

await batch.entry('episode', 'e0', 'transcribe', 'start', { podcast_id: 'p0' })
await wait()

await batch.entry('episode', 'e0', 'chunk', 'start', { podcast_id: 'p0' })
await wait()
*/

    // const bel = await seneca.entity('sys/batch').list$()
    // console.log(bel)

    const r0 = await batch.report('episode', { podcast_id: 'p0' })
    console.log(r0.format())

    const r1 = await batch.report('episode', { podcast_id: 'p0', foo: 1 })
    console.log(r1.format())


    // const entry = batch.entry('episode','ingest','start')
    // entry.end()
  })


})


async function wait(t: number = 11) {
  return new Promise((r) => setTimeout(r, t))
}


function makeSeneca(opts: any = {}): any {
  const seneca = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity')
    .use(BatchMonitor, opts)
  return seneca
}
