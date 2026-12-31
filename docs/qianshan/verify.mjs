import {parentPort,workerData} from 'node:worker_threads'
import {replay} from '../../qianshan/rules.mjs'
const {seed,ticks,events}=workerData
try{parentPort.postMessage(replay(seed,ticks,events))}
catch{parentPort.postMessage(null)}
