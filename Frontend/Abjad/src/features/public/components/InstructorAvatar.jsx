import { useState } from 'react'
import Avatar from '../../../components/common/Avatar'
import { getCourseThumbnail } from '../publicApi'

export default function InstructorAvatar({ image, size = 48 }) {
  const [failed, setFailed] = useState(false)
  return (
    <Avatar size={size} aria-hidden="true"
      src={failed ? null : getCourseThumbnail(image)} onError={() => setFailed(true)} />
  )
}
