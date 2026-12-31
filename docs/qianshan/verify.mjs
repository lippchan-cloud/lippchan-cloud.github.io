import {parentPort,workerData} from 'node:worker_threads'
import {replay} from '../../qianshan/rules.mjs'
const {seed,ticks,events,version}=workerData
try{parentPort.postMessage(replay(seed,ticks,events,version))}
catch{parentPort.postMessage(null)}
