const { Worker } = require("node:worker_threads");
/** 每个面板拥有一个执行器。新任务替换旧任务，关闭面板时释放线程。 */
class WorkerRunner {
  constructor(filename, { timeout = 10000, WorkerClass = Worker } = {}) {
    this.filename = filename;
    this.timeout = timeout;
    this.WorkerClass = WorkerClass;
    this.cancel = undefined;
  }
  run(request) {
    this.dispose();
    return new Promise((resolve) => {
      const worker = new this.WorkerClass(this.filename, {
        workerData: request,
        resourceLimits: { maxOldGenerationSizeMb: 256 },
      });
      let settled = false;
      let timer;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        this.cancel = undefined;
        void worker.terminate();
        resolve(result);
      };
      this.cancel = () => finish({ cancelled: true });
      worker.once("message", finish);
      worker.once("error", (error) => finish({ error: error.message }));
      worker.once("exit", () => finish({ error: "任务提前退出" }));
      timer = setTimeout(
        () => finish({ error: "处理超过 10 秒，请缩小输入" }),
        this.timeout,
      );
    });
  }
  dispose() {
    this.cancel?.();
  }
}
module.exports = { WorkerRunner };
