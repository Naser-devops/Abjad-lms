import api from '../../api/axios'

export default async function downloadFile(path, name, params) {
    const response = await api.get(path, { params, responseType: 'blob' })
    const file = response.data
    const extensions = {
        'text/csv': 'csv',
        'application/pdf': 'pdf',
        'image/jpeg': 'jpg',
        'image/png': 'png',
    }
    const extension = extensions[file.type.split(';')[0]]
    if (!extension || !file.size) throw new Error('Unexpected file type')

    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = name + '.' + extension
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
}
