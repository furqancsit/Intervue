import React from 'react'
import Hero from '../components/Hero'
import Features from './Features'
import Pricing from './Pricing'
import Cta from '../components/Cta'

const Home = () => {
  return (
    <div>
        <Hero/>
        
        <Features/>
        <Pricing/>
        <Cta />
    </div>
  )
}

export default Home