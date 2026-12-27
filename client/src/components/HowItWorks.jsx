///steps for its working
import { motion } from "framer-motion";
import {
  UserPlus,
  PhoneCall,
  Radio,
  ShieldCheck,
  Hospital
} from "lucide-react";


const steps = [
  {
    icon: UserPlus,
    number: "01",
    title: "Create Account",
    description:
      "Register securely and create your personal safety profile.",
  },
  {
    icon: PhoneCall,
    number: "02",
    title: "Add Emergency Contacts",
    description:
      "Connect trusted people who will be notified during emergencies.",
  },
  {
    icon: Radio,
    number: "03",
    title: "Activate SOS",
    description:
      "Press the SOS button to instantly share your emergency alert.",
  },
  {
    icon: ShieldCheck,
    number: "04",
    title: "Get Instant Help",
    description:
      "Authorities and contacts receive alerts with your live location.",
  },
  {
  icon: Hospital,
  number: "05",
  title: "Medical Assistance",
  description:
    "Hospitals receive alerts for critical situations and provide emergency support.",
},
];


function HowItWorks(){

return (

<section className="
relative
bg-[#020617]
py-20
md:py-28
overflow-hidden
">


<div className="
absolute
right-0
top-40
w-80
h-80
bg-blue-500/10
blur-[140px]
"
/>


<div className="
max-w-7xl
mx-auto
px-5
sm:px-8
lg:px-10
">


<motion.div

initial={{opacity:0,y:40}}

whileInView={{opacity:1,y:0}}

transition={{duration:.7}}

viewport={{once:true}}

className="
text-center
max-w-3xl
mx-auto
mb-16
"

>

<p className="
text-red-500
uppercase
tracking-[3px]
text-sm
font-semibold
">
Process
</p>


<h2 className="
text-3xl
sm:text-4xl
md:text-5xl
font-bold
text-white
mt-4
">

How SecureCircle
Works

</h2>


<p className="
text-gray-400
mt-5
">

Simple steps to stay protected whenever
you need emergency assistance.

</p>


</motion.div>



<div className="
grid
grid-cols-1
md:grid-cols-2
lg:grid-cols-4
gap-8
">


{
steps.map((step,index)=>{


const Icon = step.icon;


return (

<motion.div

key={index}

initial={{
opacity:0,
y:50
}}

whileInView={{
opacity:1,
y:0
}}

transition={{
duration:.6,
delay:index*.15
}}

viewport={{
once:true
}}

className="
relative
bg-white/5
border
border-white/10
rounded-3xl
p-7
backdrop-blur-xl
hover:border-blue-500/40
transition
duration-300
"


>


<div className="
flex
items-center
justify-between
mb-6
">


<div className="
w-14
h-14
rounded-2xl
bg-blue-500/10
flex
items-center
justify-center
">

<Icon
size={28}
className="text-blue-400"
/>

</div>


<span className="
text-4xl
font-bold
text-white/10
">

{step.number}

</span>


</div>


<h3 className="
text-xl
font-semibold
text-white
">

{step.title}

</h3>


<p className="
text-gray-400
mt-3
leading-relaxed
">

{step.description}

</p>


</motion.div>


)


})

}


</div>


</div>


</section>

)

}


export default HowItWorks;