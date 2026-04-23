import { sm4 } from 'sm-crypto';
import md5 from 'crypto-js/md5';

export const handleEncrypt = async (pwd: string): Promise<string> => {
  const kkk = '0123456789abcdeffedcba9876543210';
  return sm4.encrypt(pwd, kkk);
};

// 创建用户加密用md5
export const handleEncryptByMd5 = async (pwd:string):Promise<string> =>  {
  return md5(pwd).toString()
}
