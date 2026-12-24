// The editor and server share the same extensions, MIME types and size limits.
export const formats={
  jpg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',avif:'image/avif',
  pdf:'application/pdf',
  pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  odp:'application/vnd.oasis.opendocument.presentation',
  odt:'application/vnd.oasis.opendocument.text',
  ods:'application/vnd.oasis.opendocument.spreadsheet',
  txt:'text/plain',md:'text/markdown',csv:'text/csv',
  mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4',
  mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime'
}
export const images=Object.keys(formats).filter(ext=>formats[ext].startsWith('image/'))
export const limits={cover:8,attachment:250}
// Even at 250 MiB each, these files and the ZIP headers fit in classic ZIP.
export const maxFiles=16
export const extensions=field=>[...(field==='cover'?images:Object.keys(formats)),'jpeg']
export const extension=mime=>Object.keys(formats).find(ext=>formats[ext]===mime)
export function fileType(name){
  const ext=name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase()
  return ext==='jpeg'?'jpg':Object.hasOwn(formats,ext)?ext:null
}

