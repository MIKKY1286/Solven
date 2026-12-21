import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Phone, MapPin, Send, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/common/Button';
import { InputField, TextareaField } from '../../components/forms/FormControls';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';

const schema = z.object({
  fullName: z.string().min(2, 'Please enter your full name'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().optional(),
  subject: z.string().min(3, 'Please enter a subject'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    try {
      await api.post('/public/contact', values);
      setSubmitted(true);
      reset();
      toast.success('Message sent! Our admissions team will reach out shortly.');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  return (
    <div>
      <section className="bg-[#18246A] py-20 text-white">
        <div className="solven-container">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F05A1F]">Contact SOLVENN</p>
          <h1 className="mt-3 font-heading text-4xl font-extrabold text-white">
            Speak with our admissions & academic team.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Have questions about programme curricula, cohort schedules, instalment options, or
            corporate sponsorship? Send us a message.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="solven-container grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="solven-card p-6">
              <h2 className="font-heading text-lg font-bold text-[#18246A]">Direct Channels</h2>
              <div className="mt-5 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECEFFF] text-[#2B44CC]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#18246A]">Admissions Email</p>
                    <p className="text-[#6B7299]">admissions@solvenn.academy</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECEFFF] text-[#2B44CC]">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#18246A]">Phone</p>
                    <p className="text-[#6B7299]">+234 (0) 800 765 8360</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECEFFF] text-[#2B44CC]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#18246A]">Delivery Format</p>
                    <p className="text-[#6B7299]">Live Online Cohorts Globally • Lagos HQ</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="solven-card p-8">
              {submitted ? (
                <div className="py-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECEFFF] text-[#2B44CC]">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-heading text-xl font-bold text-[#18246A]">
                    Inquiry Received
                  </h3>
                  <p className="mt-2 text-sm text-[#6B7299]">
                    Thank you for contacting SOLVENN. A team member will respond to your email shortly.
                  </p>
                  <Button variant="secondary" className="mt-6" onClick={() => setSubmitted(false)}>
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <InputField
                      label="Full Name"
                      placeholder="Adaeze Okafor"
                      error={errors.fullName?.message}
                      {...register('fullName')}
                    />
                    <InputField
                      label="Email Address"
                      type="email"
                      placeholder="you@example.com"
                      error={errors.email?.message}
                      {...register('email')}
                    />
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <InputField
                      label="Phone Number (Optional)"
                      placeholder="+234 800 000 0000"
                      {...register('phone')}
                    />
                    <InputField
                      label="Subject"
                      placeholder="Cohort schedule inquiry"
                      error={errors.subject?.message}
                      {...register('subject')}
                    />
                  </div>
                  <TextareaField
                    label="Message"
                    rows={5}
                    placeholder="Tell us how we can assist you..."
                    error={errors.message?.message}
                    {...register('message')}
                  />
                  <Button type="submit" loading={isSubmitting} size="lg">
                    <Send className="h-4 w-4" /> Send Message
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
