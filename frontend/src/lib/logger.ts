export const debug = (...args: any[]) => {
  if (process.env.NODE_ENV !== 'production') {
    console.debug(...args);
  }
};

export const log = (...args: any[]) => debug(...args);
export const info = (...args: any[]) => {
  if (process.env.NODE_ENV !== 'production') {
    console.info(...args);
  }
};

export const warn = (...args: any[]) => console.warn(...args);
export const error = (...args: any[]) => console.error(...args);
