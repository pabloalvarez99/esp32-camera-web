import { pipeline, env, RawImage } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
let detector;
self.onmessage = async ({data}) => {
  try {
    if (data.type === 'load') {
      detector = await pipeline('object-detection', 'Xenova/yolos-tiny', {
        device:'wasm',dtype:'q8',
        progress_callback: p => { if (p.status === 'progress') self.postMessage({type:'progress',progress:Math.round(p.progress || 0)}); },
      });
      self.postMessage({type:'ready'});
    } else if (data.type === 'detect' && detector) {
      const image = await RawImage.fromBlob(new Blob([data.image], {type:'image/jpeg'}));
      const predictions = await detector(image, {threshold:0.6,percentage:true});
      self.postMessage({type:'result',capturedAt:data.capturedAt,people:predictions.filter(p => p.label === 'person')});
    }
  } catch (error) { self.postMessage({type:'error',message:'No se pudo ejecutar el detector. Recarga para reintentar.'}); }
};
