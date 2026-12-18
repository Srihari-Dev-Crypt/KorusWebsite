import Complaints from './complaint-form'

export default function ComplaintPage(){
  return <Complaints mailReady={!!(process.env.KORUS_MAIL_SECRET && process.env.KORUS_MAIL_URL)} />
}
