const NativeDate = Date;
global.Date = class extends NativeDate {
  constructor(...args) {
    super(...(args.length ? args : ["2026-12-17T06:30:00Z"]));
  }
  static now() {
    return new NativeDate("2026-12-17T06:30:00Z").valueOf();
  }
};
