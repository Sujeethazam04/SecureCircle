///history

const ComplaintHistory=require("../models/ComplaintHistory");




const addHistory = async(
    complaintId,
    action,
    description,
    userId
)=>{

    try{

        await ComplaintHistory.create({

            complaint: complaintId,

            action,

            description,

            performedBy:userId

        });


    }
    catch(error){

        console.log(
            "History Error:",
            error.message
        );

    }

};


module.exports = addHistory;