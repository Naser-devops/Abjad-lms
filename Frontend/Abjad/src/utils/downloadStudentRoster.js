export default function downloadStudentRoster(students, headings) {
  // Keep identifiers and names literal when opened in a spreadsheet.
  const quote = value => {
    const text = String(value ?? '')
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/u.test(text) ? "'" + text : text
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const lines = [headings, ...students.map(student => [student.id, student.name])]
  const blob = new Blob(['\uFEFF' + lines.map(line => line.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'abjad-students.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
