//this is showcase of securecircle
import { motion } from "framer-motion";
import {
  Siren,
  MapPin,
  PhoneCall,
  ShieldAlert,
  Hospital,
  Scale,
} from "lucide-react";


const alerts = [
  {
    icon: PhoneCall,
    title: "Emergency Contacts",
    text: "Your trusted contacts receive an instant SOS notification.",
  },
  {
    icon: ShieldAlert,
    title: "Police Alert",
    text: "Authorities are informed with emergency details.",
  },
  {
    icon: Hospital,
    title: "Hospital Support",
    text: "Medical assistance can be notified during critical cases.",
  },
  {
    icon: Scale,
    title: "Legal Assistance",
    text: "Get guidance from legal advisors for complaints, cyber crimes, harassment and other cases.",
  },
];


function SOSShowcase(){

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

      {/* Background Glow */}

      <div className="
      absolute
      left-0
      top-20
      w-80
      h-80
      bg-red-500/20
      blur-[140px]
      "
      />

      <div className="
      absolute
      right-0
      bottom-20
      w-80
      h-80
      bg-blue-500/10
      blur-[140px]
      "
      />


      <div className="
      relative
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
            Emergency Response
          </p>


          <h2 className="
          text-3xl
          sm:text-4xl
          md:text-5xl
          font-bold
          text-white
          mt-4
          ">
            One Tap.
            <span className="text-red-500">
              {" "}Instant Help.
            </span>
          </h2>


          <p className="
          text-gray-400
          mt-5
          ">
            Press SOS and SecureCircle connects you with
            the people who can help you the fastest.
          </p>

        </motion.div>



        <div className="
        grid
        lg:grid-cols-2
        gap-12
        items-center
        ">


          {/* SOS Button */}

          <motion.div

          initial={{
            opacity:0,
            scale:.8
          }}

          whileInView={{
            opacity:1,
            scale:1
          }}

          transition={{
            duration:.7
          }}

          viewport={{
            once:true
          }}

          className="
          flex
          justify-center
          "
          >


            <div className="
            relative
            w-72
            h-72
            sm:w-80
            sm:h-80
            rounded-full
            bg-white/5
            border
            border-white/10
            backdrop-blur-xl
            flex
            items-center
            justify-center
            "
            >

              {/* Pulse */}

              <div className="
              absolute
              w-52
              h-52
              rounded-full
              bg-red-500/20
              animate-ping
              "
              />


              <button
              className="
              relative
              w-44
              h-44
              rounded-full
              bg-red-600
              text-white
              flex
              flex-col
              items-center
              justify-center
              shadow-2xl
              hover:scale-105
              transition
              "
              >

                <Siren size={42}/>

                <span className="
                text-3xl
                font-bold
                mt-2
                ">
                  SOS
                </span>


                <span className="
                text-sm
                opacity-80
                ">
                  Emergency
                </span>


              </button>


            </div>


          </motion.div>




          {/* Alert Cards */}

          <div className="
          space-y-5
          ">


          {
            alerts.map((item,index)=>{

              const Icon=item.icon;


              return(

                <motion.div

                key={index}

                initial={{
                  opacity:0,
                  x:50
                }}

                whileInView={{
                  opacity:1,
                  x:0
                }}

                transition={{
                  duration:.6,
                  delay:index*.15
                }}

                viewport={{
                  once:true
                }}

                className="
                flex
                gap-5
                p-6
                rounded-3xl
                bg-white/5
                border
                border-white/10
                backdrop-blur-xl
                hover:border-red-500/40
                transition
                "
                >

                  <div className="
                  w-14
                  h-14
                  shrink-0
                  rounded-2xl
                  bg-red-500/10
                  flex
                  items-center
                  justify-center
                  ">

                    <Icon
                    className="text-red-500"
                    size={28}
                    />

                  </div>


                  <div>

                    <h3 className="
                    text-white
                    text-xl
                    font-semibold
                    ">
                      {item.title}
                    </h3>


                    <p className="
                    text-gray-400
                    mt-2
                    ">
                      {item.text}
                    </p>


                  </div>


                </motion.div>

              )

            })
          }


          </div>


        </div>


      </div>


    </section>

  )

}


export default SOSShowcase;