import {axiosInstance} from './axiosInstance';
export const AddDoctor = async (token, doctorData) => {
    try {
        const workingDaysString = Array.isArray(doctorData.working_days)
            ? doctorData.working_days.join(', ')
            : String(doctorData.working_days || '');

        const finaldata = {
            ...doctorData,
            working_days: workingDaysString
        };
        const response = await axiosInstance.post("/doctors", finaldata, {
            headers: {
                authorization: `Bearer ${token}`
            }
        });
        return response.data;
    } catch (error) {
        console.error('Error creating doctor:', error);
        throw error;
    }
}
export const getDoctors=async(token)=>{
    try{
        const res=await axiosInstance.get("/doctors",{
            headers:{
                authorization:`Bearer ${token}`
            }
        });
        return res.data
        
    }catch(error)
    {
        throw error

    }
}
