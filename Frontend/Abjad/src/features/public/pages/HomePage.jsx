import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, AudioLines, BookOpen, ChartNoAxesColumn, Compass, Mail } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import Loader from '../../../components/feedback/Loader'
import CourseCard from '../components/CourseCard'
import CategoryCard from '../components/CategoryCard'
import GeneralError from '../components/GeneralError'
import HomeHero from '../components/HomeHero'
import HomeInstructors from '../components/HomeInstructors'
import LearningFeatures from '../components/LearningFeatures'
import PublicFaqList from '../components/PublicFaqList'
import { getPublicCategories } from '../publicApi'
import { loadHomeCourses } from '../slices/coursesSlice'
import './home.css'

gsap.registerPlugin(ScrollTrigger)

const learningSteps = [
  { id: 'level', Icon: Compass },
  { id: 'lessons', Icon: BookOpen },
  { id: 'practice', Icon: AudioLines },
  { id: 'progress', Icon: ChartNoAxesColumn },
]

export default function HomePage() {
  const { t } = useTranslation('public')
  const dispatch = useDispatch()
  const { hash } = useLocation()
  const homeRef = useRef(null)
  const { items: courses, status: courseStatus } = useSelector(state => state.courses)
  const [categories, setCategories] = useState([])
  const [categoryStatus, setCategoryStatus] = useState('loading')
  const [categoryRetry, setCategoryRetry] = useState(0)

  useEffect(() => {
    const home = homeRef.current
    const motion = gsap.matchMedia()
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      home.querySelectorAll('[data-home-reveal]').forEach(section => {
        gsap.from(section, {
          opacity: 0,
          y: 14,
          duration: 0.45,
          ease: 'power2.out',
          immediateRender: false,
          clearProps: 'opacity,transform',
          scrollTrigger: { trigger: section, start: 'top 92%', once: true },
        })
      })
    })
    return () => motion.revert()
  }, [])

  useEffect(() => {
    if (!hash) return
    const section = document.getElementById(hash.slice(1))
    if (section && homeRef.current.contains(section)) section.scrollIntoView()
  }, [hash])

  useEffect(() => {
    dispatch(loadHomeCourses())
  }, [dispatch])

  useEffect(() => {
    const controller = new AbortController()

    getPublicCategories(controller.signal)
      .then(items => {
        setCategories(items)
        setCategoryStatus('success')
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryStatus('error')
      })

    return () => controller.abort()
  }, [categoryRetry])

  const publishedCourses = courses.filter(course => course.status === 'published')
  const featuredCourses = publishedCourses.filter(course => course.is_featured)
  const shownCourses = (featuredCourses.length ? featuredCourses : publishedCourses).slice(0, 3)

  function retryCategories() {
    setCategoryStatus('loading')
    setCategoryRetry(count => count + 1)
  }

  return (
    <div className="home-page" ref={homeRef}>
      <HomeHero />

      <section aria-labelledby="home-learning">
        <h2 className="home-section-title" id="home-learning">{t('learning.title')}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {learningSteps.map(({ id, Icon }) => (
            <Card key={id} className="home-card">
              <span className="home-icon"><Icon size={21} aria-hidden="true" /></span>
              <h3 className="mt-4 text-lg">{t('learning.' + id + '.title')}</h3>
              <p className="mt-1 text-sm text-muted">{t('learning.' + id + '.description')}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="home-about" aria-labelledby="home-about-title" data-home-reveal>
        <Card className="grid gap-6 border-s-4 border-s-primary p-6 sm:p-8 lg:grid-cols-2 lg:items-center lg:gap-10">
          <div>
            <h2 id="home-about-title" className="text-2xl sm:text-3xl">{t('about.title')}</h2>
            <p className="mt-3 max-w-prose text-muted">{t('about.intro')}</p>
            <Link to="/about" className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline">
              {t('about.learnMore')}
              <ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-lg bg-surface-hover p-5">
            <h3 className="text-lg">{t('about.purposeTitle')}</h3>
            <p className="mt-2 text-sm text-muted">{t('about.purpose')}</p>
          </div>
        </Card>
      </section>

      <LearningFeatures />

      <section id="home-courses" aria-labelledby="home-courses-title" aria-busy={courseStatus === 'loading'}>
        <h2 className="home-section-title" id="home-courses-title">
          {t(featuredCourses.length ? 'courses.featured' : 'courses.latest')}
        </h2>

        {(courseStatus === 'idle' || courseStatus === 'loading') && <Loader />}
        {courseStatus === 'error' && (
          <GeneralError message={t('courses.error')} onRetry={() => dispatch(loadHomeCourses())} />
        )}
        {courseStatus === 'success' && shownCourses.length === 0 && (
          <Card><EmptyState title={t('courses.empty')} /></Card>
        )}
        {courseStatus === 'success' && shownCourses.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {shownCourses.map(course => <CourseCard key={course.id} course={course} />)}
          </div>
        )}
      </section>

      <section id="home-categories" aria-labelledby="home-categories-title" aria-busy={categoryStatus === 'loading'}>
        <h2 className="home-section-title" id="home-categories-title">{t('categories.title')}</h2>

        {categoryStatus === 'loading' && <Loader />}
        {categoryStatus === 'error' && (
          <GeneralError message={t('categories.error')} onRetry={retryCategories} />
        )}
        {categoryStatus === 'success' && categories.length === 0 && (
          <Card><EmptyState title={t('categories.empty')} /></Card>
        )}
        {categoryStatus === 'success' && categories.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map(category => <CategoryCard key={category.id} category={category} />)}
          </div>
        )}
      </section>

      <HomeInstructors />

      <section id="home-faq" aria-labelledby="home-faq-title" className="mx-auto w-full max-w-4xl" data-home-reveal>
        <h2 id="home-faq-title" className="home-section-title">{t('faq.title')}</h2>
        <PublicFaqList />
      </section>

      <section id="home-contact" aria-labelledby="home-contact-title" className="mx-auto w-full max-w-4xl" data-home-reveal>
        <Card className="flex flex-wrap items-center justify-between gap-4 p-6 sm:p-8">
          <div>
            <h2 id="home-contact-title" className="text-2xl">{t('contact.title')}</h2>
            <p className="mt-2 text-muted">{t('contact.intro')}</p>
          </div>
          <Link to="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 font-semibold text-on-primary hover:bg-interactive">
            <Mail size={18} aria-hidden="true" />
            {t('contact.messageTitle')}
          </Link>
        </Card>
      </section>
    </div>
  )
}
