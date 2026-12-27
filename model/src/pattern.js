import * as T from 'three'

// Linear luminance. The small repeats are mipmapped so the strands resolve
// into a single warm colour in the wider views of the apartment.
export function pattern(name,n,sample){
  const pixels=new Uint8Array(n*n*4)
  let state=8426
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    const v=sample((i+.5)/n,(j+.5)/n,state/4294967296-.5)
    const k=(i+j*n)*4
    pixels[k]=pixels[k+1]=pixels[k+2]=Math.min(255,Math.max(0,v))
    pixels[k+3]=255
  }
  const t=new T.DataTexture(pixels,n,n)
  t.name=name
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.anisotropy=8
  t.needsUpdate=true
  return t
}
