///this is for features
import { motion } from "framer-motion";
    import {
    MapPin,
    Siren,
    ShieldCheck,
    UsersRound,
    Hospital,
    } from "lucide-react";


const features = [
  {
    icon: Siren,
    title: "Instant SOS Alert",
    description:
      "Send emergency alerts instantly to your trusted contacts and authorities with one tap.",
  },
  {
    icon: MapPin,
    title: "Live Location Tracking",
    description:
      "Share your real-time location during emergencies for faster response.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Protection",
    description:
      "Your safety data is protected with secure authentication and privacy controls.",
  },
  {
    icon: UsersRound,
    title: "Emergency Network",
    description:
      "Connect with police, hospitals, and trusted contacts when help is needed.",
  },
  {
  icon: Hospital,
  title: "Hospital Support",
  description:
    "Connect with medical assistance during critical emergencies for faster healthcare response.",
  },

];


function Features(){

  return (

    <section
      className="
      relative
      bg-[#020617]
      py-20
      md:py-28
      overflow-hidden
      "
    >


      {/* Glow */}

      <div className="
      absolute
      top-20
      left-0
      w-72
      h-72
      bg-red-500/10
      blur-[120px]
      "
      />


      <div className="
      max-w-7xl
      mx-auto
      px-5
      sm:px-8
      lg:px-10
      ">


        {/* Heading */}

        <motion.div

          initial={{
            opacity:0,
            y:40
          }}

          whileInView={{
            opacity:1,
            y:0
          }}

          transition={{
            duration:.7
          }}

          viewport={{
            once:true
          }}

          className="
          text-center
          max-w-3xl
          mx-auto
          mb-14
          "

        >

          <p className="
          text-red-500
          uppercase
          tracking-[3px]
          text-sm
          font-semibold
          ">
            Features
          </p>


          <h2 className="
          text-3xl
          sm:text-4xl
          md:text-5xl
          font-bold
          text-white
          mt-4
          "
          >

          Everything You Need
          For Safety

          </h2>


          <p className="
          text-gray-400
          mt-5
          text-base
          md:text-lg
          "
          >

          SecureCircle combines emergency alerts,
          location tracking and trusted connections
          into one safety platform.

          </p>


        </motion.div>



        {/* Cards */}

        <div
        className="
        grid
        grid-cols-1
        sm:grid-cols-2
        lg:grid-cols-4
        gap-6
        "
        >


        {
          features.map((feature,index)=>{


            const Icon = feature.icon;


            return(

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
                duration:.5,
                delay:index*.15
              }}

              viewport={{
                once:true
              }}


              whileHover={{
                y:-8
              }}


              className="
              group
              rounded-3xl
              bg-white/5
              border
              border-white/10
              backdrop-blur-xl
              p-6
              md:p-8
              hover:border-red-500/40
              transition
              duration-300
              "

              >


                <div
                className="
                w-14
                h-14
                rounded-2xl
                bg-red-500/10
                flex
                items-center
                justify-center
                mb-6
                group-hover:bg-red-500/20
                transition
                "
                >

                <Icon
                size={28}
                className="text-red-500"
                />

                </div>



                <h3
                className="
                text-xl
                font-semibold
                text-white
                "
                >

                {feature.title}

                </h3>


                <p
                className="
                text-gray-400
                mt-3
                leading-relaxed
                "
                >

                {feature.description}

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


export default Features;