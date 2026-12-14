const { workerData, parentPort } = require("node:worker_threads");
const { execute } = require("../tools");
execute(workerData).then(
  (result) => parentPort.postMessage(result),
  (error) => parentPort.postMessage({ error: String(error.message || error) }),
);
