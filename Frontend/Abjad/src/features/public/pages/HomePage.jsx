import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, BookOpen, ChartNoAxesColumn, Compass, Mail } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import Loader from '../../../components/feedback/Loader'
import HomeCourseCard from '../components/HomeCourseCard'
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
  { id: 'course', Icon: BookOpen },
  { id: 'progress', Icon: ChartNoAxesColumn },
]

export default function HomePage() {
  const { t } = useTranslation('public')
  const dispatch = useDispatch()
  const { hash } = useLocation()
  const homeRef = useRef(null)
  const { items: courses, status: courseStatus } = useSelector(state => state.courses)
  const { status: authStatus, role } = useSelector(state => state.auth)
  const canTakePlacement = authStatus !== 'authenticated' || role === 'student'
  const [categories, setCategories] = useState([])
  const [categoryStatus, setCategoryStatus] = useState('loading')
  const [categoryRetry, setCategoryRetry] = useState(0)

  useEffect(() => {
    const home = homeRef.current
    const motion = gsap.matchMedia()
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(home.querySelectorAll('[data-home-intro]'), {
        opacity: 0,
        y: 10,
        duration: 0.45,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
      })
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
      const layoutObserver = new ResizeObserver(() => ScrollTrigger.refresh())
      layoutObserver.observe(home)
      return () => layoutObserver.disconnect()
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
      <HomeHero canTakePlacement={canTakePlacement} />
      <LearningFeatures canTakePlacement={canTakePlacement} />

      <section id="home-courses" aria-labelledby="home-courses-title" aria-busy={courseStatus === 'loading'} data-home-reveal>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 className="home-section-title" id="home-courses-title">
            {t(featuredCourses.length ? 'courses.featured' : 'courses.latest')}
          </h2>
          <Link to="/courses" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
            {t('hero.courses')} <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        {(courseStatus === 'idle' || courseStatus === 'loading') && <Loader />}
        {courseStatus === 'error' && (
          <GeneralError message={t('courses.error')} onRetry={() => dispatch(loadHomeCourses())} />
        )}
        {courseStatus === 'success' && shownCourses.length === 0 && (
          <Card><EmptyState title={t('courses.empty')} /></Card>
        )}
        {courseStatus === 'success' && shownCourses.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shownCourses.map(course => <li key={course.id}><HomeCourseCard course={course} /></li>)}
          </ul>
        )}
      </section>

      <section className="home-learning-band" aria-labelledby="home-learning" data-home-reveal>
        <h2 className="home-section-title home-section-title-centered" id="home-learning">{t('landing.steps.title')}</h2>
        <ul className="home-learning-steps">
          {learningSteps.map(({ id, Icon }) => (
            <li key={id}><Icon size={23} strokeWidth={1.7} aria-hidden="true" />{t('landing.steps.' + id)}</li>
          ))}
        </ul>
      </section>

      <section id="home-about" aria-labelledby="home-about-title" data-home-reveal>
        <Card className="grid gap-6 p-6 sm:p-8 lg:grid-cols-2 lg:items-center lg:gap-10">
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

      <section id="home-categories" aria-labelledby="home-categories-title" aria-busy={categoryStatus === 'loading'}>
        <h2 className="home-section-title mb-5" id="home-categories-title">{t('categories.title')}</h2>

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
        <h2 id="home-faq-title" className="home-section-title home-section-title-centered">{t('faq.title')}</h2>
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
