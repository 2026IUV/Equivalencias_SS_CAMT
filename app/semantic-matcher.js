import { env, pipeline } from '@huggingface/transformers';
import wasmModuleUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs?url';
import wasmBinaryUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm?url';

const MODEL_ID = 'Xenova/multilingual-e5-small';
const BATCH_SIZE = 16;
const vectorKey = (role, text) => `${role}:${String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ')}`;

export function createCourseSemanticMatcher() {
  let extractorPromise;
  const vectors = new Map();

  async function getExtractor(onProgress) {
    if (!extractorPromise) {
      env.allowRemoteModels = false;
      env.allowLocalModels = true;
      env.localModelPath = '/models/';
      env.backends.onnx.wasm.numThreads = 1;
      env.backends.onnx.wasm.wasmPaths = {
        mjs: new URL(wasmModuleUrl, window.location.origin).href,
        wasm: new URL(wasmBinaryUrl, window.location.origin).href,
      };
      extractorPromise = pipeline('feature-extraction', MODEL_ID, {
        dtype: 'q8',
        progress_callback: event => onProgress?.(event),
      });
    }
    return extractorPromise;
  }

  async function scorePairs(sourceNames, destinationNames, onProgress) {
    async function embed(names, role, onProgress) {
      const missing = [...new Set(names.filter(name => !vectors.has(vectorKey(role, name))))];
      if (!missing.length) return;
      const extractor = await getExtractor(onProgress);
      for (let offset = 0; offset < missing.length; offset += BATCH_SIZE) {
        const batch = missing.slice(offset, offset + BATCH_SIZE);
        const output = await extractor(batch.map(name => `${role}: ${name}`), {
          pooling: 'mean',
          normalize: true,
        });
        const embeddings = output.tolist();
        batch.forEach((name, index) => vectors.set(vectorKey(role, name), embeddings[index]));
      }
    }

    await embed(sourceNames, 'query', onProgress);
    await embed(destinationNames, 'passage', onProgress);
    return sourceNames.map(source => destinationNames.map(destination => {
      const sourceVector = vectors.get(vectorKey('query', source));
      const destinationVector = vectors.get(vectorKey('passage', destination));
      return sourceVector.reduce((sum, value, index) => sum + value * destinationVector[index], 0);
    }));
  }

  return { scorePairs };
}
