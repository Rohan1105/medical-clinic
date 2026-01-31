export const log = (requestId: string, step: string, message: string) => {
  console.log(JSON.stringify({
    requestId,
    step,
    message,
    timestamp: new Date().toISOString()
  }));
};