import { Effect, Fiber, Layer } from 'effect'

// Vite keeps one disposer per module, so launch all rows under one scope.
export function launch(hot: ImportMeta['hot'], layers: readonly Layer.Layer<never>[]) {
  const fiber = Effect.runFork(Layer.launch(Layer.mergeAll(Layer.empty, ...layers)))
  hot?.dispose(() => Effect.runPromise(Fiber.interrupt(fiber)))
}
