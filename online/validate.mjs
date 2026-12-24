export function check(ok, message='Состояние игры изменилось. Попробуйте снова.') {
  if (!ok) throw Object.assign(new Error(message), {status:400})
}
export function text(value, limit, label='текста') {
  check(typeof value==='string' && value.trim() && value.length<=limit, 'Проверьте длину '+label+' (от 1 до '+limit+' знаков).')
  return value.trim()
}
