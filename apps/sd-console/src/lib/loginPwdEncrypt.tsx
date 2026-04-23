// import { getKeyApi } from "@/controllers/API/pro";
import { JSEncrypt } from 'jsencrypt';
import { getRsaPublishKeyApiV1UserPublicKeyGet } from "@/servers";

export const handleEncrypt = async (pwd: string): Promise<string> => {
  const res = await getRsaPublishKeyApiV1UserPublicKeyGet();
  if(res.status_code !== 200) return '';
  const encrypt = new JSEncrypt();
  encrypt.setPublicKey(res?.data?.public_key);
  return encrypt.encrypt(pwd) as string;
};

// export const handleLdapEncrypt = async (pwd: string): Promise<string> => {
//   const public_key:any = await getKeyApi();
//   const encrypt = new JSEncrypt();
//   encrypt.setPublicKey(public_key);
//   return encrypt.encrypt(pwd) as string;
// };

export const PWD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/
