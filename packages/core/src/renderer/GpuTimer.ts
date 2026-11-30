interface TimerExtension {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

/**
 * WebGL2 GPU timer-query wrapper. Measures only GPU time spent executing this
 * renderer's submitted commands, not total system GPU utilization.
 */
export class GpuTimer {
  private readonly ext: TimerExtension | null;
  private active: WebGLQuery | null = null;
  private readonly pending: WebGLQuery[] = [];

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as
      | TimerExtension
      | null;
  }

  get supported(): boolean {
    return this.ext !== null;
  }

  begin(): void {
    const ext = this.ext;
    if (!ext || this.active || this.pending.length > 8) return;
    const query = this.gl.createQuery();
    if (!query) return;
    this.gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
    this.active = query;
  }

  end(): void {
    const ext = this.ext;
    if (!ext || !this.active) return;
    this.gl.endQuery(ext.TIME_ELAPSED_EXT);
    this.pending.push(this.active);
    this.active = null;
  }

  /** Returns the newest resolved GPU time in milliseconds, or `null`. */
  poll(): number | null {
    const ext = this.ext;
    if (!ext) return null;

    if (this.gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      this.dropPending();
      return null;
    }

    while (this.pending.length > 0) {
      const query = this.pending[0]!;
      if (!this.gl.getQueryParameter(query, this.gl.QUERY_RESULT_AVAILABLE)) {
        break;
      }
      this.pending.shift();
      const nanoseconds = Number(
        this.gl.getQueryParameter(query, this.gl.QUERY_RESULT),
      );
      this.gl.deleteQuery(query);
      if (Number.isFinite(nanoseconds) && nanoseconds >= 0) {
        return nanoseconds / 1_000_000;
      }
    }
    return null;
  }

  dispose(): void {
    this.dropPending();
    if (this.active) {
      this.gl.deleteQuery(this.active);
      this.active = null;
    }
  }

  private dropPending(): void {
    for (const query of this.pending) this.gl.deleteQuery(query);
    this.pending.length = 0;
  }
}
