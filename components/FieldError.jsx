// What is wrong with a field, under it. The field gets errorProps(errors, name).
const idOf = (name) => `${name}-error`
export const errorProps = (errors, name) => errors[name] ? { 'aria-invalid': true, 'aria-describedby': idOf(name) } : {}

const FieldError = ({ errors, name }) => errors[name] ? <small id={idOf(name)} role="alert" className="field-error mt-1.5 block text-xs text-red-600">{errors[name]}</small> : null

export default FieldError
