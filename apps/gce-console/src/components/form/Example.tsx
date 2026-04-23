/*

export default function index() {
    const { t } = useTranslation()
    const [form, setForm] = useState({
        name: '',
        name1: []
    })
    const [name, setName] = useState('')
    const formRef = useRef(null)
    const formRef1 = useRef(null)
    const rules = {
        name: {
            required: true,
            validate: (rule, value, callback) => {
                console.log(rule, value, callback)
                if (value === '') {
                    callback(new Error('请输入密码222'));
                } else {
                    callback();
                }
            }
        },
        name1: {
            required: true,
            message: "请选择"
        },
    }
    const handleInputChange = (e) => {
        const { name, value } = e
        console.log(e)
        setForm((prev) => ({
            ...prev,
            [name]: value
        }))
    }
    const validate = () => {
        formRef.current.validate((val: boolean) => {
            if (!val) {
                return
            }
        })
        formRef1.current.validate((val: boolean) => {
            if (!val) {
                return
            }
        })
    }
    const resetFields = () => {
        formRef.current.resetFields()
    }
    return <>
        {JSON.stringify(form)}
        <Form className='' ref={formRef} formModel={form} rules={rules} setFormModel={setForm}>
            <div className=''>
                <FormItem className='' label='姓名' prop="name">
                    <Input className='ml-2 w-[200px]' value={form.name} onChange={(e) => handleInputChange({ name: 'name', value: e.target.value })} placeholder='请输入姓名'></Input>
                </FormItem>
                <FormItem className='' label='多选' prop="name1">
                    <SelectMulti value={form.name1 || []} multiple className={`ml-2`} placeholder={t('page.system.selectRole')}
                        options={[
                            { value: '1', label: "角色1" },
                            { value: '2', label: "角色2" },
                        ]} onChange={(val) => handleInputChange({ name: 'name1', value: val })}></SelectMulti>
                </FormItem>
            </div>
        </Form>

        <Form className='' ref={formRef1} formModel={form} rules={rules} labelPosition='top' inline labelWidth={'50px'}>
            <FormItem className='' label='姓名' prop="name">
                <Input className='ml-2 w-[200px]' value={form.name} onChange={(e) => handleInputChange({ name: 'name', value: e.target.value })} placeholder='请输入姓名'></Input>
            </FormItem>
            <FormItem className='' label='多选' prop="name1">
                <SelectMulti value={form.name1 || []} multiple className={`ml-2 w-[230px]`} placeholder={t('page.system.selectRole')}
                    options={[
                        { value: '1', label: "角色1" },
                        { value: '2', label: "角色2" },
                    ]} onChange={(val) => handleInputChange({ name: 'name1', value: val })}></SelectMulti>
            </FormItem>
            <FormItem className='' label='姓名' prop="name">
                <Textarea className='ml-2 w-[200px]' value={form.name} onChange={(e) => handleInputChange({ name: 'name', value: e.target.value })} placeholder='请输入姓名'></Textarea>
            </FormItem>
             <FormItem className='' label='姓名' prop="name" showErrorBorder>
                <div>
                <Textarea className='ml-2 w-[200px]' value={form.name} onChange={(e) => handleInputChange({ name: 'name', value: e.target.value })} placeholder='请输入姓名'></Textarea>
                </div>
            </FormItem>
        </Form>
        <Button onClick={validate}>验证</Button>
        <Button onClick={resetFields}>重置</Button>
    </>
}
*/
