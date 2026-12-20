import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth'
import Panel from './panel'
export const dynamic='force-dynamic'
export default async function Page(){
 const user=await getChatGPTUser()
 return <Panel logged={!!user} auth={user?chatGPTSignOutPath('/'):chatGPTSignInPath('/')}/>
}
